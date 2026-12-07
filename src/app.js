'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const MAX_BODY_BYTES = 16 * 1024; // 16 KB DoS protection
const MAX_TITLE_LENGTH = 120;
const ALLOWED_STATUSES = new Set(['pending', 'in-progress', 'completed']);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml'
};

function createInitialTasks() {
  return [
    {
      id: 'chk-01',
      title: 'Run automated unit and integration test suite',
      status: 'completed',
      owner: 'CI Pipeline',
      updatedAt: new Date().toISOString()
    },
    {
      id: 'chk-02',
      title: 'Build multi-stage container image and scan layers',
      status: 'in-progress',
      owner: 'ACR Build Agent',
      updatedAt: new Date().toISOString()
    },
    {
      id: 'chk-03',
      title: 'Verify /health endpoint after App Service rollout',
      status: 'pending',
      owner: 'Release Gate',
      updatedAt: new Date().toISOString()
    }
  ];
}

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  setSecurityHeaders(res);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let totalBytes = 0;
    const chunks = [];

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        const err = new Error('Request payload exceeds maximum allowed size (16 KB)');
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8').trim();
        if (!raw) {
          resolve({});
          return;
        }
        const parsed = JSON.parse(raw);
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
          const err = new Error('JSON body must be an object');
          err.statusCode = 400;
          reject(err);
          return;
        }
        resolve(parsed);
      } catch {
        const err = new Error('Malformed JSON payload');
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on('error', (err) => {
      err.statusCode = 400;
      reject(err);
    });
  });
}

function sanitizeText(value) {
  return String(value).replace(/[<>]/g, '').trim();
}

function createRequestHandler(config = {}) {
  const startTimeMs = Date.now();
  const appVersion = config.version || process.env.APP_VERSION || '1.0.0';
  const appEnv = config.environment || process.env.APP_ENV || process.env.NODE_ENV || 'development';
  const buildId = config.buildId || process.env.BUILD_ID || 'local-dev';
  const tasks = createInitialTasks();

  return async function handleRequest(req, res) {
    const rawUrl = req.url || '/';
    if (rawUrl.includes('..') || rawUrl.toLowerCase().includes('%2e%2e')) {
      return sendJson(res, 403, { error: 'Forbidden' });
    }
    const reqUrl = new URL(rawUrl, `http://${req.headers.host || 'localhost'}`);
    const pathname = reqUrl.pathname;
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'GET' && pathname === '/health') {
      return sendJson(res, 200, {
        status: 'healthy',
        service: 'cloudpulse-ops-portal',
        version: appVersion,
        environment: appEnv,
        buildId,
        uptimeSeconds: Math.floor((Date.now() - startTimeMs) / 1000),
        timestamp: new Date().toISOString()
      });
    }

    if (method === 'GET' && pathname === '/api/info') {
      return sendJson(res, 200, {
        application: 'CloudPulse Ops Portal',
        version: appVersion,
        environment: appEnv,
        buildId,
        nodeVersion: process.version,
        platform: process.platform,
        pipelineStages: ['BuildAndTest', 'ContainerBuildAndPush', 'DeployAndVerify']
      });
    }

    if (method === 'GET' && pathname === '/api/tasks') {
      return sendJson(res, 200, { count: tasks.length, items: tasks });
    }

    if (method === 'POST' && pathname === '/api/tasks') {
      try {
        const body = await readJsonBody(req);
        const title = typeof body.title === 'string' ? sanitizeText(body.title) : '';
        const owner = typeof body.owner === 'string' ? sanitizeText(body.owner) : 'DevOps Engineer';
        const status = typeof body.status === 'string' ? body.status.trim() : 'pending';

        if (!title || title.length > MAX_TITLE_LENGTH) {
          return sendJson(res, 400, {
            error: `Field "title" is required and must be 1-${MAX_TITLE_LENGTH} characters.`
          });
        }
        if (!ALLOWED_STATUSES.has(status)) {
          return sendJson(res, 400, {
            error: 'Field "status" must be one of: pending, in-progress, completed.'
          });
        }
        if (tasks.length >= 100) {
          return sendJson(res, 429, { error: 'Checklist item limit reached (max 100).' });
        }

        const item = {
          id: `chk-${crypto.randomBytes(3).toString('hex')}`,
          title,
          owner: owner.slice(0, 60) || 'DevOps Engineer',
          status,
          updatedAt: new Date().toISOString()
        };
        tasks.push(item);
        return sendJson(res, 201, item);
      } catch (err) {
        return sendJson(res, err.statusCode || 400, { error: err.message });
      }
    }

    if (method === 'PATCH' && pathname.startsWith('/api/tasks/')) {
      const id = pathname.slice('/api/tasks/'.length).trim();
      const target = tasks.find((t) => t.id === id);
      if (!target) {
        return sendJson(res, 404, { error: `Checklist item "${id}" not found.` });
      }
      try {
        const body = await readJsonBody(req);
        if (body.status !== undefined) {
          if (typeof body.status !== 'string' || !ALLOWED_STATUSES.has(body.status)) {
            return sendJson(res, 400, {
              error: 'Field "status" must be one of: pending, in-progress, completed.'
            });
          }
          target.status = body.status;
        }
        if (body.title !== undefined) {
          const clean = typeof body.title === 'string' ? sanitizeText(body.title) : '';
          if (!clean || clean.length > MAX_TITLE_LENGTH) {
            return sendJson(res, 400, {
              error: `Field "title" must be 1-${MAX_TITLE_LENGTH} characters.`
            });
          }
          target.title = clean;
        }
        target.updatedAt = new Date().toISOString();
        return sendJson(res, 200, target);
      } catch (err) {
        return sendJson(res, err.statusCode || 400, { error: err.message });
      }
    }

    if (method === 'GET') {
      const requested = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const resolvedPath = path.resolve(PUBLIC_DIR, requested);
      if (!resolvedPath.startsWith(PUBLIC_DIR)) {
        return sendJson(res, 403, { error: 'Forbidden' });
      }

      if (fs.existsSync(resolvedPath) && fs.statSync(resolvedPath).isFile()) {
        const ext = path.extname(resolvedPath).toLowerCase();
        const contentType = MIME_TYPES[ext] || 'application/octet-stream';
        const data = fs.readFileSync(resolvedPath);
        setSecurityHeaders(res);
        res.writeHead(200, {
          'Content-Type': contentType,
          'Content-Length': data.length
        });
        return res.end(data);
      }
    }

    return sendJson(res, 404, { error: 'Route not found', path: pathname });
  };
}

function createApp(config = {}) {
  return http.createServer(createRequestHandler(config));
}

module.exports = { createApp, createRequestHandler };

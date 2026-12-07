'use strict';

const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const { Readable } = require('node:stream');
const { createRequestHandler } = require('../src/app');

function invokeHandler(handler, { method = 'GET', url = '/', body = null, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const rawBody = body === null ? '' : (typeof body === 'string' ? body : JSON.stringify(body));
    const req = Readable.from(rawBody ? [Buffer.from(rawBody, 'utf8')] : []);
    req.method = method;
    req.url = url;
    req.headers = { host: 'localhost', ...headers };

    const responseHeaders = {};
    const chunks = [];
    let statusCode = 200;

    const res = {
      setHeader(name, value) {
        responseHeaders[name.toLowerCase()] = value;
      },
      writeHead(code, hdrs = {}) {
        statusCode = code;
        for (const [k, v] of Object.entries(hdrs)) {
          responseHeaders[k.toLowerCase()] = v;
        }
      },
      end(chunk) {
        if (chunk) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), 'utf8'));
        }
        const text = Buffer.concat(chunks).toString('utf8');
        resolve({
          status: statusCode,
          headers: responseHeaders,
          text,
          json() {
            return JSON.parse(text);
          }
        });
      }
    };

    Promise.resolve(handler(req, res)).catch(reject);
  });
}

describe('CloudPulse Ops Portal API & Web Server', () => {
  let handler;

  beforeEach(() => {
    handler = createRequestHandler({
      version: '1.2.3-test',
      environment: 'test',
      buildId: 'build-999'
    });
  });

  it('GET /health returns 200 with healthy status and security headers', async () => {
    const res = await invokeHandler(handler, { method: 'GET', url: '/health' });
    assert.equal(res.status, 200);
    assert.equal(res.headers['x-content-type-options'], 'nosniff');
    assert.equal(res.headers['x-frame-options'], 'DENY');

    const body = res.json();
    assert.equal(body.status, 'healthy');
    assert.equal(body.version, '1.2.3-test');
    assert.equal(body.environment, 'test');
    assert.equal(body.buildId, 'build-999');
  });

  it('GET /api/info returns pipeline metadata', async () => {
    const res = await invokeHandler(handler, { method: 'GET', url: '/api/info' });
    assert.equal(res.status, 200);
    const body = res.json();
    assert.equal(body.application, 'CloudPulse Ops Portal');
    assert.deepEqual(body.pipelineStages, ['BuildAndTest', 'ContainerBuildAndPush', 'DeployAndVerify']);
  });

  it('GET / serves HTML dashboard and GET /styles.css serves CSS', async () => {
    const htmlRes = await invokeHandler(handler, { method: 'GET', url: '/' });
    assert.equal(htmlRes.status, 200);
    assert.match(htmlRes.text, /CloudPulse Ops Portal/);

    const cssRes = await invokeHandler(handler, { method: 'GET', url: '/styles.css' });
    assert.equal(cssRes.status, 200);
    assert.match(cssRes.headers['content-type'], /text\/css/);
  });

  it('POST /api/tasks creates a checklist item and PATCH updates its status', async () => {
    const createRes = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/tasks',
      body: { title: 'Verify ACR webhook', owner: 'Pipeline Bot', status: 'pending' }
    });
    assert.equal(createRes.status, 201);
    const created = createRes.json();
    assert.equal(created.title, 'Verify ACR webhook');
    assert.equal(created.status, 'pending');

    const patchRes = await invokeHandler(handler, {
      method: 'PATCH',
      url: `/api/tasks/${created.id}`,
      body: { status: 'completed' }
    });
    assert.equal(patchRes.status, 200);
    const updated = patchRes.json();
    assert.equal(updated.status, 'completed');
  });

  it('POST /api/tasks rejects empty title, invalid status, or malformed JSON with 400', async () => {
    const emptyRes = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/tasks',
      body: { title: '   ' }
    });
    assert.equal(emptyRes.status, 400);

    const invalidStatusRes = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/tasks',
      body: { title: 'Valid gate', status: 'invalid-state' }
    });
    assert.equal(invalidStatusRes.status, 400);

    const malformedRes = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/tasks',
      body: '{invalid-json'
    });
    assert.equal(malformedRes.status, 400);
  });

  it('GET unknown route returns 404 JSON and path traversal returns 403', async () => {
    const res = await invokeHandler(handler, { method: 'GET', url: '/non-existent' });
    assert.equal(res.status, 404);
    assert.equal(res.json().error, 'Route not found');

    const traversal = await invokeHandler(handler, { method: 'GET', url: '/../../package.json' });
    assert.equal(traversal.status, 403);
  });
});

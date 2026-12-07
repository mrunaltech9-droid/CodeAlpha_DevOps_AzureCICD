'use strict';

const { createApp } = require('./app');

const PORT = Number.parseInt(process.env.PORT || '3000', 10);
const HOST = process.env.HOST || '0.0.0.0';

const server = createApp();

server.listen(PORT, HOST, () => {
  console.log(`[CloudPulse] Server listening on http://${HOST}:${PORT}`);
});

function shutdown(signal) {
  console.log(`[CloudPulse] Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

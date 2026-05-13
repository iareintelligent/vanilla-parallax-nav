const express = require('express');
const cors    = require('cors');
const path    = require('node:path');

const { buildRouter }              = require('./rest/routes');
const { buildStreamableHttpHandler } = require('./mcp/server');
const { registry } = require('./mcp/registry');
const { CORS_ORIGINS, DASHBOARD_DIR, MCP_PATH } = require('./config');

function createApp() {
  const app = express();
  app.use(cors({ origin: CORS_ORIGINS.includes('*') ? true : CORS_ORIGINS }));
  app.use(express.json({ limit: '5mb' }));

  // REST API
  app.use('/api', buildRouter(registry));

  // MCP — same registry, same handlers, same adapter
  const mcpHandler = buildStreamableHttpHandler(registry);
  app.all(MCP_PATH, (req, res) => mcpHandler(req, res));

  // Static dashboard
  app.use('/dashboard', express.static(DASHBOARD_DIR, { extensions: ['html'] }));
  app.get('/', (req, res) => res.redirect('/dashboard/'));

  // Tiny health probe
  app.get('/healthz', (req, res) => res.json({ ok: true, tools: registry.length }));

  return app;
}

module.exports = { createApp };

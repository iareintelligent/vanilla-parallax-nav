const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');

module.exports = {
  PORT: Number(process.env.PORT) || 8787,
  HOST: process.env.HOST || '0.0.0.0',
  DATA_DIR: process.env.DATA_DIR || path.join(ROOT, 'dashboard', 'data'),
  DASHBOARD_DIR: path.join(ROOT, 'dashboard'),
  MCP_PATH: process.env.MCP_PATH || '/mcp',
  CORS_ORIGINS: (process.env.CORS_ORIGINS || '*').split(',').map((s) => s.trim())
};

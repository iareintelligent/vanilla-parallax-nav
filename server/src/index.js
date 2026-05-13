const { createApp } = require('./app');
const { PORT, HOST } = require('./config');

const app = createApp();
app.listen(PORT, HOST, () => {
  console.log(`plantdex-server listening on http://${HOST}:${PORT}`);
  console.log(`  REST  ->  http://${HOST}:${PORT}/api/*`);
  console.log(`  MCP   ->  http://${HOST}:${PORT}/mcp  (Streamable HTTP)`);
  console.log(`  UI    ->  http://${HOST}:${PORT}/dashboard/`);
});

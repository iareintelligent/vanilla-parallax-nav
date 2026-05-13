const { McpServer }                    = require('@modelcontextprotocol/sdk/server/mcp.js');
const { StreamableHTTPServerTransport } = require('@modelcontextprotocol/sdk/server/streamableHttp.js');
function createMcpServer(registry) {
  const server = new McpServer(
    { name: 'plantdex-server', version: '0.1.0' },
    { capabilities: { tools: { listChanged: false } } }
  );

  for (const entry of registry) {
    server.registerTool(
      entry.name,
      {
        description: entry.description,
        // Provide ZodObject so the SDK can derive a JSON Schema for tools/list.
        inputSchema: entry.schema.input,
        // outputSchema deliberately omitted: REST and MCP return identical JSON,
        // and our adapter already enforces the response shape via Zod parse on the way back.
        annotations: { rest: `${entry.method} ${entry.path}` }
      },
      async (args) => {
        // SDK has already validated + transformed args against inputSchema; call the handler
        // directly so REST (which validates via invoke()) and MCP both yield identical output.
        const result = await entry.handler(args ?? {});
        return {
          content: [{ type: 'text', text: JSON.stringify(result) }],
          structuredContent: result
        };
      }
    );
  }

  return server;
}

function buildStreamableHttpHandler(registry) {
  // Stateless: SDK requires a fresh transport + server per request.
  return async (req, res) => {
    const server = createMcpServer(registry);
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on('close', () => { transport.close(); server.close(); });
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  };
}

module.exports = { createMcpServer, buildStreamableHttpHandler };

# @supershaneski/tool-registry

**Lightweight Tool Registry for LLM Function Calling**

A minimal, zero-overhead alternative to the full **Model Context Protocol (MCP)**. Perfect when you just need clean tool registration + execution without the complexity of servers, network hops, or heavy protocol layers.

---

**LLM向けの軽量なFunction Calling用ツールレジストリ**

**Model Context Protocol（MCP）** のミニマルな代替実装。サーバーやネットワーク通信、複雑なプロトコルを必要とせず、ツールの登録と実行だけをシンプルに提供します。

## Motivation

I created this package while learning about the **Model Context Protocol (MCP)**. After exploring numerous GitHub projects that use MCP, I found that some of them don’t actually require the full protocol. In many cases, the core requirement is simply registering tools and executing them in a structured way.

This package is not intended to replace MCP when its features are needed. Instead, it offers a lightweight alternative for projects that only need tool registration and execution, without the added complexity of servers, network communication, and protocol layers that often accompany MCP adoption for simple use cases.

### Why This Instead of Full MCP?

- **Much simpler** — No extra servers or protocol overhead
- **Faster** — Direct in-process function calls
- **Flexible** — Easy to use different toolsets per context
- **Safer** — Runtime `allowed` checks prevent accidental/hallucinated tool calls

Use full MCP when you need true distributed tool discovery across multiple applications.

## Features

- Simple register → execute workflow
- Built-in support for `include`/`exclude` tool filtering (great for context-aware agents)
- Runtime access control (`allowed`) to prevent unauthorized tool execution
- JSON-RPC style error handling
- Works with Gemini, OpenAI, Anthropic, and other LLM tool-calling APIs
- Tiny footprint — no dependencies
- Full TypeScript support

## Installation

```bash
npm install @supershaneski/tool-registry
```

## Quick Start

```js
import ToolRegistry from '@supershaneski/tool-registry';

const registry = new ToolRegistry();

// Register tools
registry.register('get_weather', {
  name: 'get_weather',
  description: 'Get current weather for a city',
  parameters: {
    type: 'object',
    properties: { city: { type: 'string' } },
    required: ['city']
  }
}, async (args) => {
  // Your implementation here
  return { temperature: 28, condition: 'sunny' };
});

// Get schemas for LLM
const toolSchemas = registry.getToolsForLLM();
// or with filtering:
const limitedTools = registry.getToolsForLLM({
  include: ['get_weather', 'search_web']
});
```

## Examples

For a complete example demonstrating actual LLM integration (e.g., Gemini SDK), check out the [examples/gemini-integration.js](./examples/gemini-integration.js) file.

## API

### `register(name, schema, handler)`

Registers a new tool.

### `getSchemas(options?)`

Returns tool schemas with optional filtering.

```js
registry.getSchemas({ include: ['tool1', 'tool2'] });   // whitelist
registry.getSchemas({ exclude: ['admin_tool'] });       // blacklist
```

### `getToolsForLLM(options?)`

Convenience method that returns `{ tools: [...] }` — ready to send to most LLM providers.

### `execute(name, args?, options?)`

Executes a tool with optional runtime access control.

```js
await registry.execute('get_weather', { city: 'Tokyo' });

// With runtime whitelist (recommended when using filtered schemas)
await registry.execute('get_weather', { city: 'Tokyo' }, {
  allowed: ['get_weather', 'search_web']
});
```

### Other Methods

- `has(name)` → boolean
- `list()` → string[] of tool names

## License

MIT © supershaneski



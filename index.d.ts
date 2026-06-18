/**
 * Lightweight registry and execution manager for tool schemas and handlers.
 * Designed as a simple, zero-overhead alternative to full MCP layers.
 */
export default class ToolRegistry {

    constructor();

    /**
     * Registers a tool with its schema and execution handler.
     *
     * @param name - Unique tool name.
     * @param schema - Tool schema definition (must contain `name` field).
     * @param handler - Async or sync function that executes the tool.
     */
    register(name: string, schema: { name: string; [key: string]: any }, handler: (args: any) => any): void;

    /**
     * Checks if a tool is registered.
     */
    has(name: string): boolean;

    /**
     * Returns list of all registered tool names.
     */
    list(): string[];

    /**
     * Returns tool schemas, optionally filtered.
     *
     * @param options - Filtering options
     * @param options.include - Whitelist: only return these tools
     * @param options.exclude - Blacklist: exclude these tools
     */
    getSchemas(options?: { include?: string | string[]; exclude?: string | string[] }): object[];

    /**
     * Convenience method for LLM tool calling.
     */
    getToolsForLLM(options?: { include?: string | string[]; exclude?: string | string[] }): { tools: object[] };

    /**
     * Executes a registered tool with centralized error handling and optional access control.
     *
     * @param name - Name of the tool to execute.
     * @param args - Arguments passed to the tool handler.
     * @param options - Execution options
     * @param options.allowed - Whitelist: only these tools are allowed for this execution
     */
    execute(name: string, args?: object, options?: { allowed?: string | string[] }): Promise<any>;
}

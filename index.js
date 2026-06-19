/**
 * @file Defines the ToolRegistry class.
 * @class ToolRegistry
 * @classdesc Lightweight registry and execution manager for tool schemas and handlers.
 *            Designed as a simple, zero-overhead alternative to full MCP layers.
 * @author supershaneski
 * @license MIT
 * @since 2026-06-17
 */
class ToolRegistry {

    /**
     * Creates an instance of ToolRegistry.
     */
    constructor() {
        this.tools = new Map();
    }

    /**
     * Registers a tool with its schema and execution handler.
     *
     * @param {string} name - Unique tool name.
     * @param {object} schema - Tool schema definition (must contain `name` field).
     * @param {Function} handler - Async or sync function that executes the tool.
     * @param {object} [metadata={}] - Optional metadata associated with the tool.
     * @returns {void}
     */
    register(name, schema, handler, metadata = {}) {
        if (typeof name !== 'string' || !name.trim()) {
            throw new Error('Tool name must be a non-empty string');
        }
        if (typeof handler !== 'function') {
            throw new Error('Handler must be a function');
        }
        if (!schema || typeof schema !== 'object' || !schema.name) {
            throw new Error('Schema must be an object with a `name` property');
        }
        if (name !== schema.name) {
            console.warn(`[ToolRegistry] Tool name "${name}" does not match schema.name "${schema.name}"`);
        }

        if (this.tools.has(name)) {
            console.warn(`[ToolRegistry] Overwriting existing tool: ${name}`);
        }

        this.tools.set(name, { schema, handler, metadata: metadata || {} });
    }

    /**
     * Checks if a tool is registered.
     * @param {string} name 
     * @returns {boolean}
     */
    has(name) {
        return this.tools.has(name);
    }

    /**
     * Returns list of all registered tool names.
     * @returns {string[]}
     */
    list() {
        return Array.from(this.tools.keys());
    }

    /**
     * Returns tool schemas, optionally filtered.
     *
     * @param {object} [options] - Filtering options
     * @param {string|string[]} [options.include] - Whitelist: only return these tools
     * @param {string|string[]} [options.exclude] - Blacklist: exclude these tools
     * @returns {object[]} Array of tool schema definitions
     */
    getTools(options = {}) {
        let entries = Array.from(this.tools.values());

        const { include, exclude } = options;

        if (include) {
            const includeSet = new Set(Array.isArray(include) ? include : [include]);
            entries = entries.filter(t => includeSet.has(t.schema.name));
        }

        if (exclude) {
            const excludeSet = new Set(Array.isArray(exclude) ? exclude : [exclude]);
            entries = entries.filter(t => !excludeSet.has(t.schema.name));
        }

        return entries.map(t => t.schema);
    }

    /**
     * Finds tools matching a predicate function.
     *
     * @param {Function} predicate - Function that receives a tool entry and returns a boolean.
     * @returns {object[]} Array of matching tool entries `{ name, schema, handler, metadata }`
     */
    findTools(predicate) {
        if (typeof predicate !== 'function') {
            throw new Error('Predicate must be a function');
        }
        return Array.from(this.tools.entries())
            .map(([name, entry]) => ({
                name,
                schema: entry.schema,
                handler: entry.handler,
                metadata: entry.metadata || {}
            }))
            .filter(predicate);
    }

    /**
     * Executes a registered tool with centralized error handling and optional access control.
     *
     * @param {string} name - Name of the tool to execute.
     * @param {object} [args={}] - Arguments passed to the tool handler.
     * @param {object} [options={}] - Execution options
     * @param {string|string[]} [options.allowed] - Whitelist: only these tools are allowed for this execution
     * @returns {Promise<*>} Result returned by the tool handler.
     * @throws JSON-RPC compatible error object
     */
    async execute(name, args = {}, options = {}) {
        const { allowed } = options;

        if (!this.tools.has(name)) {
            throw {
                code: -32601,
                message: `Method not found: ${name}`
            };
        }

        // Runtime access control (important when using include/exclude)
        if (allowed) {
            const allowedSet = new Set(Array.isArray(allowed) ? allowed : [allowed]);
            if (!allowedSet.has(name)) {
                throw {
                    code: -32602,
                    message: `Tool access denied: ${name}`
                };
            }
        }

        try {
            return await this.tools.get(name).handler(args);
        } catch (error) {
            // Re-throw if already in JSON-RPC format
            if (error?.code !== undefined && error?.message) {
                throw error;
            }
            throw {
                code: -32603,
                message: "Internal error",
                data: error?.message || String(error)
            };
        }
    }
}

export default ToolRegistry;
import { describe, it, expect, beforeEach } from 'vitest';
import ToolRegistry from './index.js';

describe('ToolRegistry', () => {
    let registry;

    beforeEach(() => {
        registry = new ToolRegistry();
    });

    describe('Registration', () => {
        it('should register a tool successfully', () => {
            const schema = { name: 'test_tool', description: 'A test tool' };
            const handler = () => 'result';

            expect(() => registry.register('test_tool', schema, handler)).not.toThrow();
            expect(registry.has('test_tool')).toBe(true);
            expect(registry.list()).toContain('test_tool');

            // Verify default metadata
            const found = registry.findTools(t => t.name === 'test_tool');
            expect(found[0].metadata).toEqual({});
        });

        it('should register a tool with metadata successfully', () => {
            const schema = { name: 'meta_tool', description: 'With metadata' };
            const handler = () => 'result';
            const metadata = { category: 'test-category', tags: ['meta'] };

            registry.register('meta_tool', schema, handler, metadata);
            const found = registry.findTools(t => t.name === 'meta_tool');
            expect(found[0].metadata).toEqual(metadata);
        });

        it('should throw on invalid registration', () => {
            expect(() => registry.register('', {}, () => {})).toThrow();
            expect(() => registry.register('name', {}, 'not a function')).toThrow();
            expect(() => registry.register('name', null, () => {})).toThrow();
        });

        it('should warn when overwriting a tool', () => {
            const originalWarn = console.warn;
            let warningMessage = '';

            console.warn = (msg) => {
                warningMessage = msg;
            };

            registry.register('test', { name: 'test' }, () => {});
            registry.register('test', { name: 'test' }, () => {});

            expect(warningMessage).toContain('Overwriting');

            // Restore original console.warn
            console.warn = originalWarn;
        });
    });

    describe('getTools', () => {
        beforeEach(() => {
            registry.register('tool1', { name: 'tool1', description: 'First' }, () => {});
            registry.register('tool2', { name: 'tool2', description: 'Second' }, () => {});
            registry.register('admin', { name: 'admin', description: 'Admin only' }, () => {});
        });

        it('should return all schemas by default', () => {
            const schemas = registry.getTools();
            expect(schemas).toHaveLength(3);
        });

        it('should filter with include', () => {
            const schemas = registry.getTools({ include: ['tool1', 'tool2'] });
            expect(schemas).toHaveLength(2);
            expect(schemas.map(s => s.name)).toEqual(['tool1', 'tool2']);
        });

        it('should filter with exclude', () => {
            const schemas = registry.getTools({ exclude: ['admin'] });
            expect(schemas).toHaveLength(2);
        });

        it('should support both include and exclude', () => {
            const schemas = registry.getTools({
                include: ['tool1', 'tool2', 'admin'],
                exclude: ['admin']
            });
            expect(schemas).toHaveLength(2);
        });
    });

    describe('execute', () => {
        beforeEach(() => {
            registry.register('add', { name: 'add' }, async (args) => {
                return args.a + args.b;
            });

            registry.register('dangerous', { name: 'dangerous' }, () => {
                throw new Error('This should not run');
            });
        });

        it('should execute a tool successfully', async () => {
            const result = await registry.execute('add', { a: 5, b: 3 });
            expect(result).toBe(8);
        });

        it('should throw Method not found', async () => {
            await expect(registry.execute('nonexistent')).rejects.toMatchObject({
                code: -32601,
                message: expect.stringContaining('Method not found')
            });
        });

        it('should respect allowed whitelist', async () => {
            await expect(
                registry.execute('dangerous', {}, { allowed: ['add'] })
            ).rejects.toMatchObject({
                code: -32602,
                message: expect.stringContaining('Tool access denied')
            });
        });

        it('should allow execution when tool is in allowed list', async () => {
            const result = await registry.execute('add', { a: 10, b: 20 }, { allowed: ['add'] });
            expect(result).toBe(30);
        });

        it('should wrap handler errors properly', async () => {
            registry.register('error_tool', { name: 'error_tool' }, () => {
                throw new Error('Boom');
            });

            await expect(registry.execute('error_tool')).rejects.toMatchObject({
                code: -32603,
                message: 'Internal error',
                data: 'Boom'
            });
        });
    });

    describe('findTools', () => {
        beforeEach(() => {
            registry.register('weather_tool', { name: 'weather_tool' }, () => {}, { category: 'weather', tags: ['env', 'api'] });
            registry.register('math_tool', { name: 'math_tool' }, () => {}, { category: 'math', tags: ['local', 'calculation'] });
            registry.register('another_weather', { name: 'another_weather' }, () => {}, { category: 'weather', tags: ['local'] });
            registry.register('no_meta_tool', { name: 'no_meta_tool' }, () => {});
        });

        it('should filter tools by category', () => {
            const weatherTools = registry.findTools(t => t.metadata.category === 'weather');
            expect(weatherTools).toHaveLength(2);
            expect(weatherTools.map(t => t.name)).toContain('weather_tool');
            expect(weatherTools.map(t => t.name)).toContain('another_weather');
        });

        it('should filter tools by tags', () => {
            const localTools = registry.findTools(t => t.metadata.tags?.includes('local'));
            expect(localTools).toHaveLength(2);
            expect(localTools.map(t => t.name)).toContain('math_tool');
            expect(localTools.map(t => t.name)).toContain('another_weather');
        });

        it('should match predicate for default empty metadata', () => {
            const noMeta = registry.findTools(t => !t.metadata.category);
            expect(noMeta).toHaveLength(1);
            expect(noMeta[0].name).toBe('no_meta_tool');
        });

        it('should throw if predicate is not a function', () => {
            expect(() => registry.findTools('not a function')).toThrow('Predicate must be a function');
        });
    });
});

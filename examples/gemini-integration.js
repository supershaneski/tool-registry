import { GoogleGenAI } from '@google/genai'; // or your preferred LLM SDK
import ToolRegistry from '../index.js';
//import dotenv from 'dotenv' // if using .env file for the GEMINI_API_KEY
//dotenv.config()

// 1. Initialize the tool registry
const registry = new ToolRegistry();

// 2. Register tools
registry.register(
  'get_weather',
  {
    name: 'get_weather',
    description: 'Get the current weather for a given city.',
    parameters: {
      type: 'object',
      properties: {
        city: { type: 'string', description: 'The city to get weather for' }
      },
      required: ['city']
    }
  },
  async ({ city }) => {
    // Replace with real API call
    return { temperature: '22°C', condition: 'Partly Cloudy' };
  }
);
registry.register(
  'get_events',
  {
    name: 'get_events',
    description: 'Get the events happening in a city today',
    parameters: {
      type: 'object',
      properties: {
        city: { type: 'string', description: 'The name of the city' }
      },
      required: ['city']
    }
  },
  async (args) => {
    const events = [
      {
        name: 'Summer Festival',
        place: 'City Park',
        time: '10:00 to 21:00'
      },
      {
        name: 'Jazz Night',
        place: 'Clock Tower',
        time: '18:30 to 20:00'
      }
    ]
    return {
      events: events,
      city: args.city
    }
  }
);

// 3. Setup LLM client
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function run() {
  const modelName = 'gemini-2.5-flash';
  const prompt = 'What is the weather like in Tokyo right now?';

  let messages = [{ role: 'user', parts: [{ text: prompt }] }];

  // Retrieve schemas formatted for the LLM
  const toolSchemas = registry.getSchemas();

  console.log('Sending prompt to LLM...');

  while (true) {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: messages,
      config: { 
        thinkingConfig: { thinkingBudget: 0 },
        tools: [{ functionDeclarations: toolSchemas }] 
      }
    });

    // Append the assistant's response (including any text or function calls) to the history
    if (response.candidates?.[0]?.content) {
      messages.push(response.candidates[0].content);
    }

    // Print assistant text if available
    if (response.text) {
      console.log(`\nModel: ${response.text}`);
    }

    // If no function calls are requested, we are done
    const functionCalls = response.functionCalls;
    if (!functionCalls || functionCalls.length === 0) {
      break;
    }

    console.log(`\nModel requested ${functionCalls.length} tool execution(s)...`);

    // Execute all requested tool calls in parallel and build the response parts
    const functionResponseParts = await Promise.all(
      functionCalls.map(async (toolCall) => {
        console.log(`Executing tool "${toolCall.name}" with args:`, toolCall.args);
        try {
          const result = await registry.execute(toolCall.name, toolCall.args);
          return {
            functionResponse: {
              name: toolCall.name,
              response: { output: result } // Gemini accepts arbitrary JSON objects directly
            }
          };
        } catch (error) {
          console.error(`Error executing tool "${toolCall.name}":`, error);
          return {
            functionResponse: {
              name: toolCall.name,
              response: { error: error.message || String(error) }
            }
          };
        }
      })
    );

    // Send the execution results back as a single user message containing all response parts
    messages.push({
      role: 'user',
      parts: functionResponseParts
    });
  }
}

run().catch(console.error);


// The AI service behind the assistant (AD-24), chosen by ASSISTANT_PROVIDER:
//   anthropic          Claude through the Anthropic SDK (default; caches the instructions between chats)
//   gemini             Google Gemini through its OpenAI-compatible endpoint
//   openrouter         any model on OpenRouter (Gemini, GPT, Llama, Claude…)
//   openai-compatible  any other OpenAI-style Chat Completions API at ASSISTANT_BASE_URL
// Each runs the same read-only tools in the same loop; only the wire format differs.
import Anthropic from '@anthropic-ai/sdk';
import type { AssistantTurn } from '@toymigo/core';
import { z } from 'zod';

export interface ToolSpec {
  name: string;
  description: string;
  /** JSON Schema of the tool's input. */
  parameters: { type: 'object'; properties: Record<string, unknown>; required?: string[] };
}
export type RunTool = (name: string, input: unknown) => Promise<{ content: string; isError: boolean }>;
export interface Provider {
  /** The reply to the conversation, calling tools as the model asks; null if it gave up within MAX_ROUNDS. */
  answer(system: string, turns: AssistantTurn[], tools: ToolSpec[], runTool: RunTool): Promise<string | null>;
}

/** The provider failed or refused the request (bad key, rate limit, outage). Callers show "resting". */
export class ProviderError extends Error {
  constructor(public status: number | undefined, message: string) { super(message); }
}

const MAX_ROUNDS = 6;
const MAX_TOKENS = 1500;

function anthropic(apiKey: string, model: string, baseURL: string | undefined): Provider {
  const client = new Anthropic({ apiKey, baseURL });
  return {
    async answer(system, turns, tools, runTool) {
      const anthropicTools: Anthropic.Tool[] = tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.parameters }));
      const messages: Anthropic.MessageParam[] = turns.map((t) => ({ role: t.role, content: t.content }));
      try {
        for (let round = 0; round < MAX_ROUNDS; round++) {
          const response = await client.messages.create({
            model, max_tokens: MAX_TOKENS, tools: anthropicTools, messages,
            // Tools and instructions rarely change, so later chats read them from the cache.
            system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
          });
          if (response.stop_reason !== 'tool_use') {
            return response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('\n').trim();
          }
          messages.push({ role: 'assistant', content: response.content });
          const results: Anthropic.ToolResultBlockParam[] = [];
          for (const block of response.content) {
            if (block.type !== 'tool_use') continue;
            const { content, isError } = await runTool(block.name, block.input);
            results.push({ type: 'tool_result', tool_use_id: block.id, content, is_error: isError });
          }
          messages.push({ role: 'user', content: results });
        }
        return null;
      } catch (err) {
        if (err instanceof Anthropic.APIError) throw new ProviderError(err.status, 'Anthropic API error');
        throw err;
      }
    },
  };
}

// The parts of an OpenAI-style Chat Completions response the loop uses.
const completionSchema = z.object({
  choices: z.array(z.object({
    message: z.object({
      content: z.string().nullish(),
      tool_calls: z.array(z.object({
        id: z.string(), type: z.literal('function').optional(),
        function: z.object({ name: z.string(), arguments: z.string() }),
      })).nullish(),
    }),
  })).min(1),
});

function openAiCompatible(name: string, baseUrl: string, apiKey: string, model: string): Provider {
  return {
    async answer(system, turns, tools, runTool) {
      const openAiTools = tools.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.parameters } }));
      const messages: Record<string, unknown>[] = [{ role: 'system', content: system }, ...turns.map((t) => ({ role: t.role, content: t.content }))];
      for (let round = 0; round < MAX_ROUNDS; round++) {
        const res = await fetch(`${baseUrl.replace(/\/$/, '')}/chat/completions`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
          body: JSON.stringify({ model, messages, tools: openAiTools, tool_choice: 'auto', max_tokens: MAX_TOKENS }),
        });
        if (!res.ok) throw new ProviderError(res.status, `${name} API error`);
        const parsed = completionSchema.safeParse(await res.json().catch(() => null));
        if (!parsed.success) throw new ProviderError(res.status, `${name} sent an answer in an unexpected shape`);
        const [choice] = parsed.data.choices;
        if (!choice) throw new ProviderError(res.status, `${name} sent no answer`);
        const message = choice.message;
        const calls = message.tool_calls ?? [];
        if (calls.length === 0) return (message.content ?? '').trim();
        messages.push({ role: 'assistant', content: message.content ?? null, tool_calls: calls });
        for (const call of calls) {
          let input: unknown;
          try { input = JSON.parse(call.function.arguments || '{}'); } catch { input = undefined; }
          const { content } = input === undefined
            ? { content: JSON.stringify({ error: 'Arguments were not valid JSON' }) }
            : await runTool(call.function.name, input);
          messages.push({ role: 'tool', tool_call_id: call.id, content });
        }
      }
      return null;
    },
  };
}

const PRESETS: Record<string, { baseUrl: string; keyEnv: string }> = {
  gemini: { baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', keyEnv: 'GEMINI_API_KEY' },
  openrouter: { baseUrl: 'https://openrouter.ai/api/v1', keyEnv: 'OPENROUTER_API_KEY' },
  'openai-compatible': { baseUrl: '', keyEnv: 'ASSISTANT_API_KEY' },
};

/**
 * The provider the settings ask for, or null when it isn't fully set up (no key, no model for a non-Claude
 * provider, or an unknown name): the assistant then answers "resting" instead of failing.
 * ASSISTANT_BASE_URL overrides any endpoint (a proxy, or a fake in local tests).
 */
export function providerFromEnv(env: (name: string) => string | undefined): Provider | null {
  const name = env('ASSISTANT_PROVIDER') || 'anthropic';
  const model = env('ASSISTANT_MODEL');
  const override = env('ASSISTANT_BASE_URL') || undefined;
  if (name === 'anthropic') {
    const key = env('ANTHROPIC_API_KEY');
    return key ? anthropic(key, model || 'claude-haiku-5-5', override ?? (env('ANTHROPIC_BASE_URL') || undefined)) : null;
  }
  const preset = PRESETS[name];
  const key = preset && env(preset.keyEnv);
  const baseUrl = override ?? preset?.baseUrl;
  // Other providers' model names change often, so there is no default: ASSISTANT_MODEL must name one.
  if (!preset || !key || !model || !baseUrl) return null;
  return openAiCompatible(name, baseUrl, key, model);
}

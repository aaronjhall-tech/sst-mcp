#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

/**
 * SST MCP server. A thin stdio bridge so Claude Code (and other MCP clients) can manage their
 * assigned SST tasks. It calls the SST REST API authenticated with the agent's API key.
 *
 * Env:
 *   SST_API_URL  base URL of the SST app (e.g. http://localhost:3000)
 *   SST_API_KEY  an agent API key issued in SST (sst_...)
 */
const API_URL = (process.env.SST_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const API_KEY = process.env.SST_API_KEY ?? '';

async function api(path: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${API_KEY}`,
      'content-type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`SST API ${res.status}: ${text}`);
  return text ? JSON.parse(text) : {};
}

function ok(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
}
function fail(message: string) {
  return { content: [{ type: 'text' as const, text: message }], isError: true };
}

const server = new McpServer({ name: 'sst', version: '0.1.0' });

server.registerTool(
  'get_my_tasks',
  {
    description: 'List the SST tasks assigned to this agent (optionally filtered by status/sprint).',
    inputSchema: {
      status: z.enum(['backlog', 'todo', 'in_progress', 'done']).optional(),
      sprint_id: z.string().optional(),
    },
  },
  async ({ status, sprint_id }) => {
    try {
      const qs = new URLSearchParams();
      if (status) qs.set('status', status);
      if (sprint_id) qs.set('sprint_id', sprint_id);
      const q = qs.toString();
      return ok(await api(`/api/agent/tasks${q ? `?${q}` : ''}`));
    } catch (e) {
      return fail((e as Error).message);
    }
  },
);

server.registerTool(
  'claim_task',
  {
    description: 'Claim a task: assign it to this agent and move it to in_progress.',
    inputSchema: { work_item_id: z.string() },
  },
  async ({ work_item_id }) => {
    try {
      return ok(await api(`/api/agent/tasks/${work_item_id}/claim`, { method: 'POST' }));
    } catch (e) {
      return fail((e as Error).message);
    }
  },
);

server.registerTool(
  'report_progress',
  {
    description: 'Record a progress note on a task (appears in the activity feed).',
    inputSchema: { work_item_id: z.string(), note: z.string().min(1) },
  },
  async ({ work_item_id, note }) => {
    try {
      return ok(
        await api(`/api/agent/tasks/${work_item_id}/progress`, {
          method: 'POST',
          body: JSON.stringify({ note }),
        }),
      );
    } catch (e) {
      return fail((e as Error).message);
    }
  },
);

server.registerTool(
  'complete_task',
  {
    description: 'Mark a task as done.',
    inputSchema: { work_item_id: z.string() },
  },
  async ({ work_item_id }) => {
    try {
      return ok(await api(`/api/agent/tasks/${work_item_id}/complete`, { method: 'POST' }));
    } catch (e) {
      return fail((e as Error).message);
    }
  },
);

server.registerTool(
  'log_token_usage',
  {
    description:
      'Record token usage for a task so SST can report cost by user, agent, and task.',
    inputSchema: {
      work_item_id: z.string(),
      model: z.string(),
      input_tokens: z.number().int().nonnegative(),
      output_tokens: z.number().int().nonnegative(),
    },
  },
  async ({ work_item_id, model, input_tokens, output_tokens }) => {
    try {
      return ok(
        await api('/api/agent/token-usage', {
          method: 'POST',
          body: JSON.stringify({ work_item_id, model, input_tokens, output_tokens }),
        }),
      );
    } catch (e) {
      return fail((e as Error).message);
    }
  },
);

server.registerTool(
  'post_standup',
  {
    description:
      'Post (or update) your daily standup for a project: what you did, what you plan, and blockers. One entry per day; posting again updates it.',
    inputSchema: {
      project_id: z.string(),
      date: z.string().optional(),
      yesterday: z.string().optional(),
      today: z.string().optional(),
      blockers: z.string().optional(),
    },
  },
  async ({ project_id, date, yesterday, today, blockers }) => {
    try {
      return ok(
        await api('/api/agent/standups', {
          method: 'POST',
          body: JSON.stringify({ project_id, date, yesterday, today, blockers }),
        }),
      );
    } catch (e) {
      return fail((e as Error).message);
    }
  },
);

await server.connect(new StdioServerTransport());

# sst-mcp

MCP server for **Simple Scrum Tools (SST)**. It lets Claude Code (and other MCP
clients) read and update the SST tasks assigned to an agent, over the SST REST API.

It is a thin **stdio bridge**: it stores no data and only forwards authenticated
calls to your SST instance using your agent API key.

## Prerequisites

- An SST agent **API key** (`sst_…`), issued on the **Agents** page of your SST workspace.
- Your SST app URL (e.g. `https://simplescrumtools.com`).
- Node.js 20+.

## Use it (recommended — via npx, no clone)

> Requires the package to be published to npm as `sst-mcp`.

```
claude mcp add sst \
  -e SST_API_URL=https://simplescrumtools.com \
  -e SST_API_KEY=sst_your_key_here \
  -- npx -y sst-mcp
```

## Use it from a clone

```
git clone https://github.com/aaronjhall-tech/sst-mcp
cd sst-mcp
npm install
npm run build
```

Then register it (use the absolute path to `dist/index.js`):

```
claude mcp add sst \
  -e SST_API_URL=https://simplescrumtools.com \
  -e SST_API_KEY=sst_your_key_here \
  -- node /absolute/path/to/sst-mcp/dist/index.js
```

## Verify

```
claude mcp list   # sst → ✔ Connected
```

Or run `/mcp` inside Claude Code. Add `--scope user` to the `claude mcp add`
command to make it available in every project.

## Environment

| Variable | Description |
|----------|-------------|
| `SST_API_URL` | Base URL of your SST app |
| `SST_API_KEY` | Agent API key (`sst_…`) |

## Tools

- `get_my_tasks` — list tasks assigned to this agent (filter by status/sprint)
- `claim_task` — claim a task (assign to you + move to in_progress)
- `report_progress` — add a progress note (shows in the activity feed)
- `complete_task` — mark a task done
- `log_token_usage` — record token usage so SST can report cost
- `post_standup` — post/update your daily standup for a project

## License

MIT

# @easyp/mcp-server

**EasyP Studio MCP Server** — AI prompt optimization as a native tool in Claude Desktop, Cursor, Windsurf & more.

Optimize creative concepts into production-ready prompts for **20+ AI platforms** including Sora, Runway, Kling, Midjourney, DALL-E, Flux, and more.

## Features

| Tool | Description | Credits |
|------|-------------|---------|
| `optimize_prompt` | Turn any concept into a platform-optimized AI prompt | 1 |
| `batch_generate` | Generate for multiple platforms in one call | 1 per platform |
| `analyze_image` | Reverse-engineer an image into a recreation prompt | 2 |
| `list_platforms` | Show all 20 supported AI platforms | 0 |
| `list_genres` | Show all genres/styles (Cinematic, Anime, Horror...) | 0 |
| `list_formats` | Show all aspect ratios (16:9, 9:16, 1:1...) | 0 |
| `check_usage` | Check credits and tier info | 0 |
| `list_tiers` | Show all API tiers and limits | 0 |
| `health_check` | Verify API connectivity | 0 |

### Special Modes

- **Masterpiece Mode** — Ultra-detailed prompts with lens, film stock, color grading, and cinematic direction
- **Stealth Mode** — Intelligent content rewriting to navigate platform filters while preserving creative intent
- **Batch Mode** — Same concept optimized for multiple platforms simultaneously

## Quick Start

### 1. Get your API key

Sign up at [easypstudio.ai](https://easypstudio.ai) and subscribe to an API tier.

### 2. Install

```bash
git clone https://github.com/afterhourtv-bot/easyp-mcp-server.git
cd easyp-mcp-server
npm install
npm run build
```

### 3. Configure Claude Desktop

Edit `~/Library/Application Support/Claude/claude_desktop_config.json` (Mac) or `%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "easyp": {
      "command": "node",
      "args": ["/FULL/PATH/TO/easyp-mcp-server/dist/index.js"],
      "env": {
        "EASYP_API_KEY": "ep_live_your_key_here"
      }
    }
  }
}
```

### 4. Configure Cursor

In Cursor Settings → MCP Servers → Add:

```json
{
  "easyp": {
    "command": "node",
    "args": ["/FULL/PATH/TO/easyp-mcp-server/dist/index.js"],
    "env": {
      "EASYP_API_KEY": "ep_live_your_key_here"
    }
  }
}
```

### 5. Restart Claude Desktop / Cursor

The tools will appear automatically.

## Usage Examples

Once connected, just ask naturally:

```
"Optimize a prompt for a neon-lit cyberpunk chase scene for Runway"

"Generate this concept for Sora, Runway, and Kling: a whale swimming through clouds"

"Check my remaining credits"

"What platforms does EasyP support?"

"Create a masterpiece prompt for an epic fantasy battle scene for Midjourney"

"Use stealth mode to optimize: [your creative concept]"
```

## API Tiers

| Tier | Price | BYOK Price | Calls/Month | Features |
|------|-------|------------|-------------|----------|
| **Starter** | $20/mo | $15/mo | 2,000 | PRIME optimization, Email support |
| **Pro** ⭐ | $60/mo | $35/mo | 8,000 | PRIME optimization, Priority support, MCP integration |
| **Business** | $120/mo | $75/mo | 25,000 | PRIME optimization, Dedicated support, MCP integration, 99.9% SLA |

> **BYOK** = Bring Your Own Key — use your own LLM API key at a reduced rate.

Get your key at [easypstudio.ai/pricing](https://easypstudio.ai/pricing)

## Supported Platforms

**Video**: Sora, Runway, Kling, Pika, Luma, Vidu, Hailuo, Wan, PixVerse, Veo, Seedance, MiniMax, Haiper

**Image**: Midjourney, DALL-E, Flux, Stable Diffusion, Ideogram, Leonardo, Firefly

## License

MIT — [EasyP Studio](https://easypstudio.ai)

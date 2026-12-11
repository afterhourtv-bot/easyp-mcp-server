#!/usr/bin/env node

// ══════════════════════════════════════════════════════════════════════════════
// EasyP Studio MCP Server v1.0.0
// AI Prompt Optimization for Claude Desktop, Cursor, Windsurf & more
// https://easypstudio.ai
// ══════════════════════════════════════════════════════════════════════════════

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

// ══════════════════════════════════════════════════════════════════════════════
// CONFIG
// ══════════════════════════════════════════════════════════════════════════════

const VERSION = "1.2.0";
const API_BASE = "https://dnnojzseweebfyldtxpl.supabase.co/functions/v1/easyp-api";
const ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRubm9qenNld2VlYmZ5bGR0eHBsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM2NjYxNzcsImV4cCI6MjA3OTI0MjE3N30.pUrHxHUK_1nt-pRev4_weB-BBe4B1c39DGS2b8bHRrI";

const API_KEY = process.env.EASYP_API_KEY || "";

// ══════════════════════════════════════════════════════════════════════════════
// API CLIENT
// ══════════════════════════════════════════════════════════════════════════════

interface ApiResponse {
  [key: string]: any;
  error?: string;
}

const providerKey=process.env.EASYP_GEMINI_API_KEY?.trim();
const language=z.enum(["en","es","fr","pt","it","ru","ar","hi","zh","ja","ko"]).optional().describe("Language of the output prompt");
const purpose=z.string().max(100).optional().describe("Intended use of the prompt");
const idempotency_key=z.string().regex(/^[A-Za-z0-9._:-]{1,128}$/).optional().describe("Reuse this ID when retrying the same operation within 24 hours.");
async function callEasyPApi(body: Record<string, any>, retryKey?:string): Promise<ApiResponse> {
  if (!API_KEY) {
    return { error: "EASYP_API_KEY not configured. Get your key at https://easypstudio.ai/pricing" };
  }

  try {
    const response = await fetch(API_BASE, {
      method: "POST",
      redirect: "error",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${ANON_KEY}`,
        "x-api-key": API_KEY,
        "x-easyp-contract":"2.2",
        ...(retryKey ? {"Idempotency-Key":retryKey} : {}),
        ...(providerKey && ["optimize","batch","analyze_image"].includes(body.action) ? {"x-easyp-gemini-key":providerKey} : {}),
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(45000),
    });

    const data = await response.json() as ApiResponse;

    if (!response.ok && !(data.status==="failed" && Array.isArray(data.results))) {
      return { error: data.error || `API returned ${response.status}` };
    }

    return data;
  } catch (err: any) {
    if (err.name === "TimeoutError") {
      return { error: "Request timed out after 45s. Try a shorter concept." };
    }
    return { error: `Connection failed: ${err.message}` };
  }
}

function formatResult(data: ApiResponse): { isError?:boolean; content: Array<{ type: "text"; text: string }> } {
  if (data.error) {
    return { isError:true, content: [{ type: "text", text: `❌ Error: ${data.error}` }] };
  }
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
}

// ══════════════════════════════════════════════════════════════════════════════
// MCP SERVER
// ══════════════════════════════════════════════════════════════════════════════

const server = new McpServer({
  name: "easyp-studio",
  version: VERSION,
});

// ─────────────────────────────────────────────────────────────────────────────
// TOOL: optimize_prompt
// ─────────────────────────────────────────────────────────────────────────────
server.tool(
  "optimize_prompt",
  "Optimize a creative concept into a production-ready AI prompt for video/image generation platforms like Sora, Runway, Kling, Midjourney, DALL-E and 15+ more. Supports platform-specific optimization, genre styling, Masterpiece Mode for ultra-detailed prompts, and Stealth Mode for content filter navigation.",
  {
    language, purpose, idempotency_key,
    concept: z.string().describe("The creative idea or concept to optimize into a prompt (e.g. 'A robot walking through Tokyo at sunset')"),
    platform: z.string().optional().describe("Target AI platform: Sora, Runway, Kling, Pika, Luma, Vidu, Hailuo, Wan, PixVerse, Veo, Midjourney, DALL-E, Flux, Stable Diffusion, Ideogram, Leonardo, Firefly, Seedance, MiniMax, Haiper"),
    genre: z.string().optional().describe("Genre/style: Cinematic, Documentary, Anime, Horror, Sci-Fi, Fantasy, Commercial, Music Video, Abstract, Nature, Fashion, Sports"),
    format: z.string().optional().describe("Aspect ratio: 16:9, 9:16, 1:1, 4:3, 21:9, 3:4"),
    mode: z.string().optional().describe("'masterpiece' for ultra-detailed cinematic prompts with lens, film stock, color grading details. Default: 'enhance'"),
    stealth: z.boolean().optional().describe("Enable Stealth Mode: use original visual descriptions while preserving creative intent"),
    duration: z.string().optional().describe("Video duration hint: 5s, 10s, 15s, 25s"),
    camera: z.string().optional().describe("Camera movement: dolly, pan, tilt, crane, tracking, steadicam, handheld, drone"),
    lighting: z.string().optional().describe("Lighting style: golden hour, neon, volumetric, chiaroscuro, natural, studio"),
    mood: z.string().optional().describe("Mood/atmosphere: epic, melancholic, mysterious, energetic, serene, dystopian"),
  },
  async (args) => {
    const result = await callEasyPApi({
      action: "optimize",
      language: args.language, purpose:args.purpose,
      concept: args.concept,
      platform: args.platform,
      genre: args.genre,
      format: args.format,
      mode: args.mode || "enhance",
      stealth: args.stealth || false,
      duration: args.duration,
      camera: args.camera,
      lighting: args.lighting,
      mood: args.mood,
    },args.idempotency_key);

    if (result.prompt && !result.error) {
      const meta = [];
      if (result.platform) meta.push(`Platform: ${result.platform}`);
      if (result.mode) meta.push(`Mode: ${result.mode}`);
      if (result.usage) meta.push(`Credits used: ${result.usage.credits_used}, remaining: ${result.usage.credits_remaining}`);
      if (result.latency_ms) meta.push(`Latency: ${result.latency_ms}ms`);

      const text = `${result.prompt}\n\n---\n${meta.join(" | ")}`;
      return { content: [{ type: "text", text }] };
    }

    return formatResult(result);
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// TOOL: batch_generate
// ─────────────────────────────────────────────────────────────────────────────
server.tool(
  "batch_generate",
  "Generate optimized prompts for the SAME concept across multiple AI platforms simultaneously. Each platform gets a specifically tailored prompt. Bills one credit per successful platform.",
  {
    language, purpose, idempotency_key,
    concept: z.string().describe("The creative concept to optimize"),
    platforms: z.array(z.string()).describe("Array of target platforms, e.g. ['Sora', 'Runway', 'Kling']"),
    genre: z.string().optional().describe("Genre/style to apply across all platforms"),
    mode: z.string().optional().describe("'masterpiece' for ultra-detailed prompts"),
    stealth: z.boolean().optional().describe("Enable Stealth Mode across all platforms"),
  },
  async (args) => {
    const result = await callEasyPApi({
      action: "batch",
      language: args.language, purpose:args.purpose,
      concept: args.concept,
      platforms: args.platforms,
      genre: args.genre,
      mode: args.mode,
      stealth: args.stealth,
    },args.idempotency_key);

    if (result.results && !result.error) {
      const lines: string[] = [];
      for (const r of result.results as Array<{ platform: string; prompt: string }>) {
        lines.push(`═══ ${r.platform.toUpperCase()} ═══`);
        lines.push(r.prompt);
        lines.push("");
      }
      if (result.errors) {
        lines.push("⚠️ Failed platforms:");
        for (const e of result.errors as Array<{ platform: string; error: string }>) {
          lines.push(`  ${e.platform}: ${e.error}`);
        }
      }
      if (result.usage) {
        lines.push(`---`);
        lines.push(`Credits used: ${(result.usage as any).credits_used} | Remaining: ${(result.usage as any).credits_remaining}`);
      }
      return { ...(result.results.length===0 && result.errors?.length ? {isError:true} : {}), content: [{ type: "text", text: lines.join("\n") }] };
    }

    return formatResult(result);
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// TOOL: analyze_image
// ─────────────────────────────────────────────────────────────────────────────
server.tool(
  "analyze_image",
  "Analyze an image (via base64 data) and generate a detailed prompt that can recreate it on AI platforms. Useful for reverse-engineering visual styles. Costs 2 credits.",
  {
    language, purpose, idempotency_key,
    concept: z.string().optional().describe("Optional text guidance for the analysis (e.g. 'Focus on the lighting and composition')"),
    image_base64: z.string().describe("Base64-encoded image data"),
    image_mime_type: z.string().optional().describe("Image MIME type: image/jpeg, image/png, image/webp. Default: image/jpeg"),
  },
  async (args) => {
    const result = await callEasyPApi({
      action: "analyze_image",
      language: args.language, purpose:args.purpose,
      concept: args.concept || "Analyze this image and generate a detailed prompt to recreate it.",
      imageParts: [{
        mimeType: args.image_mime_type || "image/jpeg",
        data: args.image_base64,
      }],
    },args.idempotency_key);

    if (result.prompt && !result.error) {
      return { content: [{ type: "text", text: `${result.prompt}\n\n---\nCredits used: 2 | Remaining: ${result.usage?.credits_remaining ?? "unknown"}` }] };
    }

    return formatResult(result);
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// TOOL: list_platforms
// ─────────────────────────────────────────────────────────────────────────────
server.tool(
  "list_platforms",
  "List all 20 supported AI video/image generation platforms that EasyP can optimize prompts for.",
  {},
  async () => {
    const result = await callEasyPApi({ action: "platforms" });
    if (result.platforms) {
      return { content: [{ type: "text", text: `Supported platforms (${result.count}):\n${(result.platforms as string[]).join(", ")}` }] };
    }
    return formatResult(result);
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// TOOL: list_genres
// ─────────────────────────────────────────────────────────────────────────────
server.tool(
  "list_genres",
  "List all supported genres and styles for prompt optimization.",
  {},
  async () => {
    const result = await callEasyPApi({ action: "genres" });
    if (result.genres) {
      return { content: [{ type: "text", text: `Supported genres (${result.count}):\n${(result.genres as string[]).join(", ")}` }] };
    }
    return formatResult(result);
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// TOOL: list_formats
// ─────────────────────────────────────────────────────────────────────────────
server.tool(
  "list_formats",
  "List all supported aspect ratio formats for prompt optimization.",
  {},
  async () => {
    const result = await callEasyPApi({ action: "formats" });
    if (result.formats) {
      return { content: [{ type: "text", text: `Supported formats:\n${(result.formats as string[]).join(", ")}` }] };
    }
    return formatResult(result);
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// TOOL: check_usage
// ─────────────────────────────────────────────────────────────────────────────
server.tool(
  "check_usage",
  "Check your EasyP API usage: remaining credits, tier, and rate limits.",
  {},
  async () => {
    const result = await callEasyPApi({ action: "usage" });
    if (result.tier) {
      const lines = [
        `Tier: ${result.tier}`,
        `Credits remaining: ${result.credits_remaining}`,
        `Monthly credits: ${result.credits_monthly}`,
      ];
      if (result.limits) {
        const limits = result.limits as any;
        lines.push(`Rate: ${limits.rate_per_minute || limits.minute}/min`);
        lines.push(`Max input: ${limits.max_input_chars || limits.maxInputChars} chars`);
        lines.push(`Batch size: ${limits.batch_size || limits.batch} platforms`);
      }
      return { content: [{ type: "text", text: lines.join("\n") }] };
    }
    return formatResult(result);
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// TOOL: list_tiers
// ─────────────────────────────────────────────────────────────────────────────
server.tool(
  "list_tiers",
  "Show all available EasyP API subscription tiers with pricing and capabilities.",
  {},
  async () => {
    const result=await callEasyPApi({action:"tiers"});
    return formatResult(result);
  }
);

// ─────────────────────────────────────────────────────────────────────────────
// TOOL: health_check
// ─────────────────────────────────────────────────────────────────────────────
server.tool(
  "health_check",
  "Check EasyP API connectivity, version, and your account status.",
  {},
  async () => {
    const result = await callEasyPApi({ action: "ping" });
    if (result.status === "ok") {
      const lines = [
        `✅ EasyP API is online`,
        `Version: ${result.version}`,
        `Model: ${result.model}`,
        `Tier: ${result.tier}`,
        `Credits: ${result.credits_remaining}`,
        `Timestamp: ${result.timestamp}`,
      ];
      return { content: [{ type: "text", text: lines.join("\n") }] };
    }
    return formatResult(result);
  }
);

// ══════════════════════════════════════════════════════════════════════════════
// CONNECT
// ══════════════════════════════════════════════════════════════════════════════

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error(`EasyP MCP Server v${VERSION} running on stdio`);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});

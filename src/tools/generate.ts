import { apiFetch, buildQuery } from "../lib/api-client.js";
import { arg, defineTool, requireString, type ToolDefinition } from "../lib/types.js";
import { BRIEF_PLATFORMS, GENERATE_PLATFORMS } from "./platforms.js";

/**
 * AI writing, media, and model discovery helpers. Writing/media generation
 * routes spend the plan's monthly AI allowance and declare `generate:write`,
 * while model catalog discovery declares `posts:read`:
 *   POST /generate            src/app/api/generate/route.ts
 *   POST /generate/enhance    src/app/api/generate/enhance/route.ts
 *   POST /generate/plan       src/app/api/generate/plan/route.ts
 *   POST /generate/hashtags   src/app/api/generate/hashtags/route.ts
 *   GET  /generate/optimize   src/app/api/generate/optimize/route.ts
 *   POST /generate/image      src/app/api/generate/image/route.ts
 *   POST /generate/ink        src/app/api/generate/ink/route.ts
 *   POST /generate/audio      src/app/api/generate/audio/route.ts
 *   GET  /generate/models     src/app/api/generate/models/route.ts
 *
 * They change nothing the user can see except generate_posts, which saves
 * drafts — but each call spends allowance, so none is marked read-only.
 */
export const generateTools: ToolDefinition[] = [
  defineTool({
    name: "generate_posts",
    category: "ai",
    scopes: ["generate:write"],
    description:
      "Write AI post variants about a topic for one or more platforms — up to 5 per platform — and save them as drafts (visible in list_drafts). Nothing is scheduled or published. Each call counts against the plan's monthly AI generation allowance.",
    annotations: {
      title: "Generate post drafts",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      required: ["topic", "platforms"],
      properties: {
        topic: { type: "string", description: "Topic or brief for the posts (3–500 characters)." },
        platforms: {
          type: "array",
          items: { type: "string", enum: [...GENERATE_PLATFORMS] },
          minItems: 1,
          description: "Platforms to write for (at least one).",
        },
        tone: {
          type: "string",
          enum: ["professional", "casual", "technical", "inspirational"],
          description: "Writing tone (default professional).",
        },
        count: { type: "number", description: "Variants per platform, 1–5 (default 3)." },
      },
    },
    handler: (ctx, args) =>
      apiFetch(ctx, "/generate", {
        method: "POST",
        body: JSON.stringify({
          topic: args.topic,
          platforms: args.platforms,
          tone: args.tone,
          count: args.count,
        }),
      }),
  }),

  defineTool({
    name: "enhance_topic",
    category: "ai",
    description:
      "Rewrite a raw topic or idea into a structured content brief: a sharper topic, suggested tone, content angles and key messages for the chosen platforms. Saves nothing; counts against the monthly AI allowance. Feed the result to generate_plan or generate_posts.",
    scopes: ["generate:write"],
    annotations: {
      title: "Enhance topic into brief",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      required: ["raw_topic", "platforms"],
      properties: {
        raw_topic: { type: "string", description: "Raw topic or idea (3–500 characters)." },
        goal: {
          type: "string",
          enum: ["awareness", "engagement", "conversion", "viral"],
          description: "Content goal (default engagement).",
        },
        audience: { type: "string", description: "Target audience, up to 200 characters." },
        platforms: {
          type: "array",
          items: { type: "string", enum: [...BRIEF_PLATFORMS] },
          minItems: 1,
          description: "Target platforms (at least one).",
        },
      },
    },
    handler: (ctx, args) =>
      apiFetch(ctx, "/generate/enhance", {
        method: "POST",
        body: JSON.stringify({
          rawTopic: arg(args, "raw_topic", "rawTopic"),
          goal: args.goal,
          audience: args.audience,
          platforms: args.platforms,
        }),
      }),
  }),

  defineTool({
    name: "generate_plan",
    category: "ai",
    description:
      "For a topic or brief, suggest hook options, the best posting time slots, and trending hashtags per platform. Saves nothing and schedules nothing; counts against the monthly AI allowance.",
    scopes: ["generate:write"],
    annotations: {
      title: "Generate posting plan",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      required: ["enhanced_topic", "platforms"],
      properties: {
        enhanced_topic: {
          type: "string",
          description: "Topic or content brief (3–1000 characters), e.g. from enhance_topic.",
        },
        platforms: {
          type: "array",
          items: { type: "string", enum: [...BRIEF_PLATFORMS] },
          minItems: 1,
          description: "Target platforms (at least one).",
        },
      },
    },
    handler: (ctx, args) =>
      apiFetch(ctx, "/generate/plan", {
        method: "POST",
        body: JSON.stringify({
          enhancedTopic: arg(args, "enhanced_topic", "enhancedTopic"),
          platforms: args.platforms,
        }),
      }),
  }),

  defineTool({
    name: "research_hashtags",
    category: "ai",
    description:
      "Build a tiered hashtag strategy for a keyword across platforms — broad, mid and niche tags plus each platform's algorithm signals. Saves nothing; counts against the monthly AI allowance.",
    scopes: ["generate:write"],
    annotations: {
      title: "Research hashtags",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      required: ["keyword", "platforms"],
      properties: {
        keyword: { type: "string", description: "Primary keyword or topic (2–200 characters)." },
        niche: { type: "string", description: "Content niche, up to 100 characters." },
        platforms: {
          type: "array",
          items: { type: "string", enum: [...GENERATE_PLATFORMS] },
          minItems: 1,
          maxItems: 7,
          description: "Target platforms (at least one).",
        },
        goal: {
          type: "string",
          enum: ["awareness", "engagement", "conversion", "viral"],
          description: "Strategy goal (default awareness).",
        },
      },
    },
    handler: (ctx, args) =>
      apiFetch(ctx, "/generate/hashtags", {
        method: "POST",
        body: JSON.stringify({
          keyword: args.keyword,
          niche: args.niche,
          platforms: args.platforms,
          goal: args.goal,
        }),
      }),
  }),

  defineTool({
    name: "get_optimization_insights",
    category: "ai",
    description:
      "Analyse the last 30 days of post metrics with AI and return the best time of day, best tone, top hashtags, prompt suggestions and per-platform insights. Changes nothing, but each call counts against the monthly AI allowance.",
    scopes: ["generate:write"],
    annotations: {
      title: "Get optimization insights",
      readOnlyHint: false,
      destructiveHint: false,
      idempotentHint: false,
      openWorldHint: true,
    },
    inputSchema: {
      type: "object",
      properties: {
        platform: {
          type: "string",
          enum: [...GENERATE_PLATFORMS],
          description: "Only this platform's posts. Omit for all platforms.",
        },
      },
    },
    handler: (ctx, args) =>
      apiFetch(ctx, `/generate/optimize${buildQuery({ platform: args.platform })}`),
  }),
  defineTool({
    name: "generate_image",
    category: "ai",
    description:
      "Generate an image for a post from a text prompt, sized for the platform (16:9 for X, LinkedIn and YouTube, square for Instagram and Threads, 9:16 for TikTok), and store it in the user's media. Returns its URL to attach to a post. Uses one AI image action from the plan's quota. Nothing is posted.",
    scopes: ["generate:write"],
    annotations: { title: "Generate post image", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    inputSchema: {
      type: "object",
      required: ["prompt"],
      properties: {
        prompt: { type: "string", minLength: 10, maxLength: 1000, description: "What the image should show." },
        platform: {
          type: "string",
          enum: ["twitter", "linkedin", "instagram", "threads", "tiktok", "youtube"],
          description: "Platform to size it for (default twitter).",
        },
        model: {
          type: "string",
          enum: ["misar-image", "misar-image-fast", "misar-image-pro", "assisters-image-v1"],
          description: "Image model to use (default misar-image, with automatic fallback to assisters-image-v1).",
        },
      },
    },
    handler: (ctx, args) => {
      const body: Record<string, unknown> = { prompt: requireString(args, "prompt") };
      const platform = arg(args, "platform");
      if (platform !== undefined) body.platform = platform;
      const model = arg(args, "model");
      if (model !== undefined) body.model = model;
      return apiFetch(ctx, "/generate/image", { method: "POST", body: JSON.stringify(body) });
    },
  }),

  defineTool({
    name: "generate_ink",
    category: "ai",
    description:
      "Draft books, ebook chapters, long-form articles, newsletters, threads, or editorial guides using Misar Ink (misar-ink*) with built-in content safety and continuity checks. Counts against the monthly AI text allowance.",
    scopes: ["generate:write"],
    annotations: { title: "Generate Misar Ink writing", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    inputSchema: {
      type: "object",
      required: ["prompt"],
      properties: {
        prompt: { type: "string", minLength: 5, maxLength: 8000, description: "Writing brief or chapter instructions." },
        title: { type: "string", maxLength: 200, description: "Optional title for the book, chapter, or article." },
        format: {
          type: "string",
          enum: ["book_outline", "ebook_chapter", "article", "newsletter", "thread", "guide", "copy"],
          description: "Editorial output format (default article).",
        },
        model: {
          type: "string",
          description: "Misar Ink model id, e.g. misar-ink, misar-ink-fast, or misar-ink-pro (two-pass editorial polish).",
        },
        audience: {
          type: "string",
          enum: ["children", "middle-grade", "young-adult", "adult"],
          description: "Target audience for content safety rules (default adult).",
        },
        tone: { type: "string", maxLength: 80, description: "Desired writing tone." },
        word_count: { type: "number", description: "Target word count (100–6000)." },
        outline: { type: "string", maxLength: 4000, description: "Optional outline or continuity notes." },
        pipeline: {
          type: "string",
          enum: ["standard", "editorial"],
          description: "Drafting pipeline (editorial adds a second continuity/polish pass).",
        },
      },
    },
    handler: (ctx, args) => {
      const body: Record<string, unknown> = { prompt: requireString(args, "prompt") };
      const title = arg(args, "title");
      if (title !== undefined) body.title = title;
      const format = arg(args, "format");
      if (format !== undefined) body.format = format;
      const model = arg(args, "model");
      if (model !== undefined) body.model = model;
      const audience = arg(args, "audience");
      if (audience !== undefined) body.audience = audience;
      const tone = arg(args, "tone");
      if (tone !== undefined) body.tone = tone;
      const wordCount = arg(args, "word_count", "wordCount");
      if (wordCount !== undefined) body.wordCount = wordCount;
      const outline = arg(args, "outline");
      if (outline !== undefined) body.outline = outline;
      const pipeline = arg(args, "pipeline");
      if (pipeline !== undefined) body.pipeline = pipeline;
      return apiFetch(ctx, "/generate/ink", { method: "POST", body: JSON.stringify(body) });
    },
  }),

  defineTool({
    name: "generate_audio",
    category: "ai",
    description:
      "Generate songs, instrumental music tracks (misar-audio-music), or spoken voiceovers and podcast audio (misar-audio-speech) via Misar Audio, stored in the user's media bucket. Uses one AI media action from the plan's quota.",
    scopes: ["generate:write"],
    annotations: { title: "Generate Misar Audio", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    inputSchema: {
      type: "object",
      required: ["prompt"],
      properties: {
        prompt: { type: "string", minLength: 3, maxLength: 4000, description: "Music style prompt or text script to narrate." },
        model: {
          type: "string",
          description: "Misar Audio model id (default misar-audio; options include misar-audio-music and misar-audio-speech).",
        },
        mode: {
          type: "string",
          enum: ["music", "speech"],
          description: "Force music synthesis or speech TTS instead of inferring from model/prompt.",
        },
        lyrics: { type: "string", maxLength: 4000, description: "Optional song lyrics for music generation." },
        duration_seconds: { type: "number", description: "Target duration in seconds for music generation (5–300)." },
        voice: { type: "string", maxLength: 60, description: "Preset speech voice id, e.g. nova, alloy, echo, onyx, shimmer, fable." },
        format: { type: "string", enum: ["mp3", "wav"], description: "Audio container format for speech (default mp3)." },
      },
    },
    handler: (ctx, args) => {
      const body: Record<string, unknown> = { prompt: requireString(args, "prompt") };
      const model = arg(args, "model");
      if (model !== undefined) body.model = model;
      const mode = arg(args, "mode");
      if (mode !== undefined) body.mode = mode;
      const lyrics = arg(args, "lyrics");
      if (lyrics !== undefined) body.lyrics = lyrics;
      const durationSeconds = arg(args, "duration_seconds", "durationSeconds");
      if (durationSeconds !== undefined) body.durationSeconds = durationSeconds;
      const voice = arg(args, "voice");
      if (voice !== undefined) body.voice = voice;
      const format = arg(args, "format");
      if (format !== undefined) body.format = format;
      return apiFetch(ctx, "/generate/audio", { method: "POST", body: JSON.stringify(body) });
    },
  }),

  defineTool({
    name: "list_ai_models",
    category: "ai",
    description:
      "List Misar.AI models available across MisarPost (misar-video*, misar-image*, misar-ink*, misar-audio*, and general misar-* models), or route a task prompt to the recommended model family. Read-only and free.",
    scopes: ["posts:read"],
    annotations: { title: "List Misar AI models", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      properties: {
        family: {
          type: "string",
          enum: ["video", "image", "ink", "audio", "general"],
          description: "Filter models by Misar family.",
        },
        task: {
          type: "string",
          maxLength: 2000,
          description: "Optional prompt or intent string to return the recommended model id and family.",
        },
      },
    },
    handler: (ctx, args) => apiFetch(ctx, `/generate/models${buildQuery({ family: args.family, task: args.task })}`),
  }),
];

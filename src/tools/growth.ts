import { apiFetch, buildQuery } from "../lib/api-client.js";
import { arg, defineTool, requireString, type ToolDefinition } from "../lib/types.js";

/**
 * Growth Hub (Empire plan) + Domain Boost SEO/Backlink engine.
 *
 * Routes (MisarPost, `withAuth({ scope })`):
 *   GET  /growth/overview         → src/app/api/growth/overview/route.ts
 *   GET  /growth/opportunities    → src/app/api/growth/opportunities/route.ts
 *   GET  /growth/playbooks        → src/app/api/growth/playbooks/route.ts
 *   GET  /growth/next-opportunity → src/app/api/growth/next-opportunity/route.ts
 *   POST /growth/url-audit        → src/app/api/growth/url-audit/route.ts
 *   POST /growth/verify-backlinks → src/app/api/growth/verify-backlinks/route.ts
 *   POST /growth/domain-boost     → src/app/api/growth/domain-boost/route.ts
 */
const EMPIRE_NOTE = " Requires the Empire plan; on other plans it returns an upgrade message.";

export const growthTools: ToolDefinition[] = [
  defineTool({
    name: "get_growth_overview",
    category: "growth",
    scopes: ["analytics:read"],
    description:
      "Get the Growth Hub overview for the last 7, 30 or 90 days: per-platform engagement trend lines, the weakest-performing platforms (bottlenecks), which post formats perform best, and which platforms have real trend data behind their suggestions." +
      EMPIRE_NOTE,
    annotations: {
      title: "Get growth overview",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      properties: {
        days: { type: "number", enum: [7, 30, 90], description: "Window in days (default 30)." },
      },
    },
    handler: (ctx, args) => apiFetch(ctx, `/growth/overview${buildQuery({ days: args.days })}`),
  }),

  defineTool({
    name: "list_growth_opportunities",
    category: "growth",
    scopes: ["analytics:read"],
    description:
      "List rising trends worth posting about now, limited to the user's niches and to platforms they have connected, each with the hashtag, its growth, and a posting suggestion. Returns an empty list — never an invented one — when no real signal exists." +
      EMPIRE_NOTE,
    annotations: {
      title: "List growth opportunities",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: { type: "object", properties: {} },
    handler: (ctx) => apiFetch(ctx, "/growth/opportunities"),
  }),

  defineTool({
    name: "list_growth_playbooks",
    category: "growth",
    scopes: ["analytics:read"],
    description:
      "Get per-platform growth playbooks for the user's connected platforms — cadence, format, timing and anti-spam guidance compiled from each platform's official creator documentation, with source links." +
      EMPIRE_NOTE,
    annotations: {
      title: "List growth playbooks",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: { type: "object", properties: {} },
    handler: (ctx) => apiFetch(ctx, "/growth/playbooks"),
  }),
  defineTool({
    name: "get_next_growth_opportunity",
    category: "growth",
    scopes: ["analytics:read"],
    description:
      "Get the single best next content opportunity for the user's connected platforms and niches — a compact version of list_growth_opportunities. Returns `{ opportunity: null }` rather than an invented one when there is no real signal." +
      EMPIRE_NOTE,
    annotations: { title: "Get next growth opportunity", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: { type: "object", properties: {} },
    handler: (ctx) => apiFetch(ctx, "/growth/next-opportunity"),
  }),

  defineTool({
    name: "audit_url_seo",
    category: "growth",
    scopes: ["analytics:read"],
    description:
      "Run an on-page technical SEO & AEO pre-flight audit on a target https:// URL (title, meta description, self-canonical, robots indexability, OpenGraph, JSON-LD) and return top matching free referring-domain directories. Read-only and does not spend AI quota.",
    annotations: { title: "Audit URL SEO readiness", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    inputSchema: {
      type: "object",
      required: ["url"],
      properties: {
        url: { type: "string", description: "Public https:// URL to audit (e.g. https://www.lelo.ink)." },
        keywords: { type: "array", items: { type: "string" }, description: "Optional keywords to rank matching directories." },
        include_directories: { type: "boolean", description: "Include recommended referring-domain directories (default true)." },
      },
    },
    handler: (ctx, args) => {
      const body: Record<string, unknown> = { url: requireString(args, "url") };
      const keywords = arg(args, "keywords");
      if (keywords !== undefined) body.keywords = keywords;
      const includeDirectories = arg(args, "include_directories", "includeDirectories");
      if (includeDirectories !== undefined) body.includeDirectories = includeDirectories;
      return apiFetch(ctx, "/growth/url-audit", { method: "POST", body: JSON.stringify(body) });
    },
  }),

  defineTool({
    name: "verify_backlinks",
    category: "growth",
    scopes: ["analytics:read"],
    description:
      "Verify live syndicated posts and directory listings for outbound links (dofollow vs nofollow/ugc), anchor text, and canonical alignment pointing to a target domain. Leave source_urls empty to auto-scan recent published posts and listing submissions.",
    annotations: { title: "Verify live backlinks & canonicals", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    inputSchema: {
      type: "object",
      required: ["target_domain"],
      properties: {
        target_domain: { type: "string", description: "Target domain or URL to verify backlinks for (e.g. lelo.ink)." },
        source_urls: { type: "array", items: { type: "string" }, description: "Up to 10 public https:// URLs to inspect directly." },
      },
    },
    handler: (ctx, args) => {
      const body: Record<string, unknown> = {
        targetDomain: requireString(args, "target_domain", "targetDomain"),
      };
      const sourceUrls = arg(args, "source_urls", "sourceUrls");
      if (sourceUrls !== undefined) body.sourceUrls = sourceUrls;
      return apiFetch(ctx, "/growth/verify-backlinks", { method: "POST", body: JSON.stringify(body) });
    },
  }),

  defineTool({
    name: "generate_domain_boost",
    category: "growth",
    scopes: ["generate:write"],
    description:
      "Turn one URL and optional brief into a full SEO/DR campaign: pre-flight URL audit, an AEO/GEO long-form canonical companion article ready for Dev.to/Hashnode/Medium/WordPress, native social variants, top free directory recommendations, and optional directory profile sync. Consumes one AI text action.",
    annotations: { title: "Generate domain boost campaign", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    inputSchema: {
      type: "object",
      required: ["url"],
      properties: {
        url: { type: "string", description: "Public https:// URL to promote (e.g. https://www.lelo.ink)." },
        brief: { type: "string", maxLength: 4000, description: "Optional campaign angle or product positioning notes." },
        target_keywords: { type: "array", items: { type: "string" }, description: "Target keywords for SEO metadata and directory ranking." },
        sync_listing_profile: { type: "boolean", description: "Also sync extracted facts to listing_profiles for directory kits (default false)." },
      },
    },
    handler: (ctx, args) => {
      const body: Record<string, unknown> = { url: requireString(args, "url") };
      const brief = arg(args, "brief");
      if (brief !== undefined) body.brief = brief;
      const targetKeywords = arg(args, "target_keywords", "targetKeywords");
      if (targetKeywords !== undefined) body.targetKeywords = targetKeywords;
      const syncListingProfile = arg(args, "sync_listing_profile", "syncListingProfile");
      if (syncListingProfile !== undefined) body.syncListingProfile = syncListingProfile;
      return apiFetch(ctx, "/growth/domain-boost", { method: "POST", body: JSON.stringify(body) });
    },
  }),

  defineTool({
    name: "list_showcases",
    category: "growth",
    scopes: ["posts:read"],
    description:
      "List your moderated MisarPost public Showcase entries along with their domain verification status, DNS TXT / HTML meta instructions, and editorial attribution link status.",
    annotations: { title: "List public showcase entries", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      properties: {},
    },
    handler: (ctx) => apiFetch(ctx, "/growth/showcase", { method: "GET" }),
  }),

  defineTool({
    name: "publish_showcase",
    category: "growth",
    scopes: ["posts:write"],
    description:
      "Create or update a moderated public Showcase profile on misarpost.com/showcase/[slug] for a public https:// domain and generate DNS TXT / HTML meta verification tokens.",
    annotations: { title: "Publish domain showcase", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    inputSchema: {
      type: "object",
      required: ["url", "title", "summary"],
      properties: {
        url: { type: "string", description: "Public https:// URL for the showcased domain or landing page." },
        title: { type: "string", minLength: 3, maxLength: 160, description: "Showcase entry title (3-160 characters)." },
        tagline: { type: "string", maxLength: 220, description: "Optional short one-line summary (up to 220 characters)." },
        summary: { type: "string", minLength: 40, maxLength: 15000, description: "Editorial overview markdown/text (at least 40 chars; >=150 words qualifies for verified editorial link attribution)." },
        tags: { type: "array", items: { type: "string" }, description: "Up to 8 topic tags." },
      },
    },
    handler: (ctx, args) => {
      const body: Record<string, unknown> = {
        url: requireString(args, "url"),
        title: requireString(args, "title"),
        summary: requireString(args, "summary"),
      };
      const tagline = arg(args, "tagline");
      if (tagline !== undefined) body.tagline = tagline;
      const tags = arg(args, "tags");
      if (tags !== undefined) body.tags = tags;
      return apiFetch(ctx, "/growth/showcase", { method: "POST", body: JSON.stringify(body) });
    },
  }),

  defineTool({
    name: "verify_showcase_domain",
    category: "growth",
    scopes: ["posts:write"],
    description:
      "Verify domain ownership for a public Showcase entry by checking DNS TXT (_misarpost.<domain> or apex) or <meta name=\"misarpost-verify\"> on the target https:// page.",
    annotations: { title: "Verify showcase domain ownership", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    inputSchema: {
      type: "object",
      required: ["showcase_id"],
      properties: {
        showcase_id: { type: "string", description: "UUID of the showcase entry returned by publish_showcase or list_showcases." },
      },
    },
    handler: (ctx, args) => {
      const showcaseId = requireString(args, "showcase_id", "showcaseId");
      return apiFetch(ctx, `/growth/showcase/${encodeURIComponent(showcaseId)}/verify`, { method: "POST" });
    },
  }),

  defineTool({
    name: "get_safe_rollout_plan",
    category: "growth",
    scopes: ["analytics:read"],
    description:
      "Build an anti-penalty 4-wave DR/SEO authority rollout roadmap across 5,000+ live free, no-backlink-required directories (Wave 0 instant indexing + Waves 1-3 paced by domain maturity), safe anchor ratios, and optional copy spam/stuffing checks.",
    annotations: { title: "Build safe SEO rollout plan", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    inputSchema: {
      type: "object",
      required: ["url"],
      properties: {
        url: { type: "string", description: "Public https:// URL to build a safe authority rollout plan for." },
        brand_name: { type: "string", description: "Optional brand or product name used for safe branded anchor ratios." },
        domain_age: { type: "string", enum: ["new", "growing", "established"], description: "Domain maturity determining daily/weekly submission caps (default: growing)." },
        keywords: { type: "array", items: { type: "string" }, description: "Up to 12 target keywords to match niche directories and check density." },
        draft_text: { type: "string", description: "Optional draft submission copy to inspect for keyword stuffing, UTM dilution, or link-scheme phrasing." },
        limit_per_wave: { type: "integer", minimum: 3, maximum: 30, description: "Directories returned per wave (3-30, default 12)." },
        instant_only: { type: "boolean", description: "Return only instant-postable platforms (MisarPost channels + instant self-serve sites) with no review queue." },
        min_dr: { type: "integer", minimum: 0, maximum: 100, description: "Minimum Domain Rating (0-100) filter for recommended directories." },
      },
    },
    handler: (ctx, args) => {
      const body: Record<string, unknown> = {
        url: requireString(args, "url"),
      };
      const brandName = arg(args, "brand_name", "brandName");
      if (brandName !== undefined) body.brandName = brandName;
      const domainAge = arg(args, "domain_age", "domainAge");
      if (domainAge !== undefined) body.domainAge = domainAge;
      const keywords = arg(args, "keywords");
      if (keywords !== undefined) body.keywords = keywords;
      const draftText = arg(args, "draft_text", "draftText");
      if (draftText !== undefined) body.draftText = draftText;
      const limitPerWave = arg(args, "limit_per_wave", "limitPerWave");
      if (limitPerWave !== undefined) body.limitPerWave = limitPerWave;
      const instantOnly = arg(args, "instant_only", "instantOnly");
      if (instantOnly !== undefined) body.instantOnly = instantOnly;
      const minDr = arg(args, "min_dr", "minDr");
      if (minDr !== undefined) body.minDr = minDr;
      return apiFetch(ctx, "/growth/rollout-plan", { method: "POST", body: JSON.stringify(body) });
    },
  }),
];

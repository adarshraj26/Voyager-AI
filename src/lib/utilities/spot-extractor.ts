export interface ExtractedUrlContent {
  normalizedUrl: string;
  platform: string;
  title: string | null;
  snippet: string | null;
}

function isSafePublicUrl(url: URL): boolean {
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  const host = url.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host.endsWith(".local") ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
    /^169\.254\./.test(host)
  ) {
    return false;
  }
  return true;
}

function detectSourcePlatform(hostname: string): string {
  const h = hostname.toLowerCase();
  if (h.includes("youtube.") || h.includes("youtu.be")) return "YouTube";
  if (h.includes("instagram.")) return "Instagram Reel";
  if (h.includes("reddit.")) return "Reddit";
  if (h.includes("medium.") || h.includes("substack.")) return "Travel Blog";
  return hostname.replace(/^www\./, "");
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

export async function fetchPublicTravelSourceContent(
  rawUrl: string
): Promise<ExtractedUrlContent | null> {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (!isSafePublicUrl(parsed)) return null;

  const platform = detectSourcePlatform(parsed.hostname);

  // YouTube oEmbed gives clean title & creator without needing an API key or scraping HTML
  if (platform === "YouTube") {
    try {
      const oembedRes = await fetch(
        `https://www.youtube.com/oembed?url=${encodeURIComponent(
          parsed.toString()
        )}&format=json`,
        { signal: AbortSignal.timeout(4500) }
      );
      if (oembedRes.ok) {
        const json = (await oembedRes.json()) as {
          title?: string;
          author_name?: string;
        };
        if (json.title) {
          return {
            normalizedUrl: parsed.toString(),
            platform,
            title: json.title,
            snippet: json.author_name ? `Video by ${json.author_name}: ${json.title}` : json.title,
          };
        }
      }
    } catch {
      // fall through to generic metadata check
    }
  }

  try {
    const res = await fetch(parsed.toString(), {
      method: "GET",
      redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; VoyagerAI/1.0)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(4500),
    });

    const contentType = res.headers.get("content-type") ?? "";
    if (!res.ok || !contentType.includes("text/html")) {
      return {
        normalizedUrl: res.url || parsed.toString(),
        platform,
        title: null,
        snippet: null,
      };
    }

    const html = (await res.text()).slice(0, 120000);
    if (
      /cf-browser-verification|captcha|verify you are human|access denied/i.test(
        html.slice(0, 4000)
      )
    ) {
      return {
        normalizedUrl: res.url || parsed.toString(),
        platform,
        title: null,
        snippet: null,
      };
    }

    const titleMatch =
      html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ??
      html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const descMatch = html.match(
      /<meta[^>]+(?:property|name)=["'](?:og:description|description)["'][^>]+content=["']([^"']+)["']/i
    );
    const bodyText = stripHtmlTags(html).slice(0, 2600);

    return {
      normalizedUrl: res.url || parsed.toString(),
      platform,
      title: titleMatch?.[1]?.trim() ?? null,
      snippet: [descMatch?.[1]?.trim(), bodyText].filter(Boolean).join(" | ").slice(0, 2800),
    };
  } catch {
    return {
      normalizedUrl: parsed.toString(),
      platform,
      title: null,
      snippet: null,
    };
  }
}

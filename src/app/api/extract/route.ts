import { NextResponse } from "next/server";
import {
  buildSmartLink,
  cleanUrl,
  extractTimelineFromText,
} from "@/lib/smart-parse";
import { HackathonLink, TimelineStep } from "@/types/hackathon";

const PRIVATE_HOST_REGEX =
  /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.0\.0\.0|\[::1\]|172\.(1[6-9]|2\d|3[0-1])\.)/i;

function isSafeExternalUrl(raw: string): URL | null {
  const cleaned = cleanUrl(raw);
  if (!cleaned) return null;
  try {
    const u = new URL(cleaned);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (!u.hostname || !u.hostname.includes(".")) return null;
    if (PRIVATE_HOST_REGEX.test(u.hostname)) return null;
    if (u.hostname.endsWith(".local") || u.hostname.endsWith(".internal")) return null;
    return u;
  } catch {
    return null;
  }
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#064;/g, "@")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      try {
        return String.fromCodePoint(parseInt(hex, 16));
      } catch {
        return "";
      }
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      try {
        return String.fromCodePoint(parseInt(dec, 10));
      } catch {
        return "";
      }
    });
}

function extractMeta(html: string, prop: string): string {
  const r1 = new RegExp(
    `<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=["']([^"']+)["']`,
    "i"
  ).exec(html);
  if (r1?.[1]) return decodeHtmlEntities(r1[1]).trim();

  const r2 = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${prop}["']`,
    "i"
  ).exec(html);
  if (r2?.[1]) return decodeHtmlEntities(r2[1]).trim();
  return "";
}

function htmlToLines(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, "\n")
      .replace(/<style[\s\S]*?<\/style>/gi, "\n")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, "\n")
      .replace(/<[^>]+>/g, "\n")
  )
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

async function fetchHtml(url: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; HackTrackBot/1.0; +https://hackaton-tracker.vercel.app)",
        Accept: "text/html,application/xhtml+xml",
        "Accept-Language": "id-ID,id;q=0.9,en;q=0.8",
      },
      redirect: "follow",
      cache: "no-store",
    });
    if (!res.ok) return null;
    const text = await res.text();
    return text.slice(0, 350_000);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { url?: string };
    const safeUrl = typeof body?.url === "string" ? isSafeExternalUrl(body.url) : null;
    if (!safeUrl) {
      return NextResponse.json(
        { error: "Masukkan link https:// yang valid terlebih dahulu." },
        { status: 400 }
      );
    }

    const links: HackathonLink[] = [];
    const pushLink = (u: string, label?: string) => {
      const built = buildSmartLink(u, label);
      if (built && !links.some((l) => l.url === built.url)) {
        links.push(built);
      }
    };

    pushLink(safeUrl.toString());

    let name = "";
    let organizer = "";
    let notes = "";
    let deadline: string | undefined;
    let timeline: TimelineStep[] = [];

    const isInstagram =
      safeUrl.hostname.includes("instagram.com") ||
      safeUrl.hostname.includes("instagr.am");

    if (isInstagram) {
      const shortcodeMatch = /\/(?:p|reel|tv)\/([A-Za-z0-9_-]+)/.exec(safeUrl.pathname);
      const shortcode = shortcodeMatch?.[1];

      const [mainHtml, embedHtml] = await Promise.all([
        fetchHtml(safeUrl.toString()),
        shortcode
          ? fetchHtml(`https://www.instagram.com/p/${shortcode}/embed/captioned/`)
          : Promise.resolve(null),
      ]);

      const ogTitle = mainHtml ? extractMeta(mainHtml, "og:title") : "";
      const ogDesc = mainHtml ? extractMeta(mainHtml, "og:description") : "";
      const embedPlain = embedHtml ? htmlToLines(embedHtml) : "";
      const combinedCaption = [ogDesc, ogTitle, embedPlain].filter(Boolean).join("\n");

      // Extract organizer from "username on Instagram:"
      const orgMatch = /^([^:]+?)\s+on Instagram/i.exec(ogTitle);
      if (orgMatch?.[1]) {
        organizer = orgMatch[1].trim().slice(0, 70);
      }

      // Extract quoted caption for cleaner title/notes
      const quoteMatch = /:\s*"([\s\S]+)"/.exec(ogDesc || ogTitle);
      const captionBody = (quoteMatch?.[1] || embedPlain || "").trim();
      const firstMeaningfulLine = captionBody
        .split(/\r?\n/)
        .map((l) => l.trim())
        .find((l) => l.length >= 4 && !/^https?:\/\//i.test(l));

      if (firstMeaningfulLine) {
        name = firstMeaningfulLine.replace(/^\[|\]$/g, "").trim().slice(0, 90);
      }

      const extracted = extractTimelineFromText(combinedCaption);
      deadline = extracted.deadline;
      timeline = extracted.timeline;

      // Discover external links mentioned in caption (e.g. my.hacktiv8.com/..., hackathonupnvjt.id, gdgocipb.com)
      const mentionedUrls = new Set<string>();
      for (const m of combinedCaption.matchAll(
        /\b((?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:com|id|io|org|co|dev|app|ai|xyz)(?:\/[^\s"'<>)]*)?)/gi
      )) {
        const candidate = m[1];
        if (/instagram\.com|facebook\.com|fbcdn|cdninstagram|meta\.com/i.test(candidate)) {
          continue;
        }
        const safeExtra = isSafeExternalUrl(candidate);
        if (safeExtra) {
          mentionedUrls.add(safeExtra.toString());
        }
      }

      for (const extraUrl of Array.from(mentionedUrls).slice(0, 2)) {
        pushLink(extraUrl);
        // If IG caption didn't include dates, peek at the linked official site!
        if (timeline.length === 0) {
          const siteHtml = await fetchHtml(extraUrl);
          if (siteHtml) {
            const siteTitle =
              extractMeta(siteHtml, "og:title") ||
              decodeHtmlEntities(/<title[^>]*>([^<]+)<\/title>/i.exec(siteHtml)?.[1] || "").trim();
            if (siteTitle && siteTitle.length >= 4) {
              name = siteTitle.split(/[|·—-]/)[0]?.trim() || name;
            }
            const siteExtracted = extractTimelineFromText(htmlToLines(siteHtml));
            if (siteExtracted.deadline) deadline = siteExtracted.deadline;
            if (siteExtracted.timeline.length > 0) timeline = siteExtracted.timeline;
            const siteDesc = extractMeta(siteHtml, "description") || extractMeta(siteHtml, "og:description");
            if (siteDesc && !notes) notes = siteDesc.slice(0, 240);
          }
        }
      }

      if (!notes && captionBody) {
        notes = captionBody.replace(/\s+/g, " ").slice(0, 220);
      }
    } else {
      const html = await fetchHtml(safeUrl.toString());
      if (!html) {
        return NextResponse.json(
          { error: "Website tidak bisa diakses otomatis. Coba tempel teksnya di tab Tempel Catatan." },
          { status: 422 }
        );
      }

      const rawTitle =
        extractMeta(html, "og:title") ||
        decodeHtmlEntities(/<title[^>]*>([^<]+)<\/title>/i.exec(html)?.[1] || "").trim();
      const rawDesc =
        extractMeta(html, "og:description") || extractMeta(html, "description");

      if (rawTitle) {
        name = rawTitle.split(/[|·—]/)[0]?.trim().slice(0, 95) || rawTitle.slice(0, 95);
      }
      if (rawDesc) {
        notes = rawDesc.slice(0, 240);
      }

      const plain = htmlToLines(html);
      const extracted = extractTimelineFromText(plain);
      deadline = extracted.deadline;
      timeline = extracted.timeline;
    }

    return NextResponse.json({
      name,
      organizer,
      deadline,
      timeline,
      links,
      notes,
    });
  } catch (err) {
    console.error("POST /api/extract error:", err);
    return NextResponse.json(
      { error: "Gagal mengambil info dari link." },
      { status: 500 }
    );
  }
}

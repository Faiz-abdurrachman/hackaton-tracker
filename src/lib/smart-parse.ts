import {
  HackathonLink,
  HackathonStatus,
  LINK_KIND_LABELS,
  LinkKind,
} from "@/types/hackathon";

export function makeId(prefix = "id"): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Cleans messy copied URLs:
 * - Unwraps accidental `https://www.google.com/search?q=https://...` or `/url?q=...`
 * - Adds `https://` when protocol is omitted
 * - Rejects non-http(s) schemes (like javascript:)
 */
export function cleanUrl(raw: string): string {
  let trimmed = raw.trim().replace(/[)>.,;]+$/, "");
  if (!trimmed) return "";

  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
    if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(trimmed)) {
      trimmed = `https://${trimmed}`;
    } else {
      return "";
    }
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "";
    }

    // Unwrap accidental Google search/redirect URLs (e.g. google.com/search?q=https://...)
    const isGoogle =
      parsed.hostname === "www.google.com" || parsed.hostname === "google.com";
    if (isGoogle && (parsed.pathname === "/search" || parsed.pathname === "/url")) {
      const target = parsed.searchParams.get("q") || parsed.searchParams.get("url");
      if (target && /^https?:\/\//i.test(target.trim())) {
        return cleanUrl(target.trim());
      }
    }

    return parsed.toString();
  } catch {
    return "";
  }
}

export function detectLinkKind(url: string, hint = ""): LinkKind {
  const lowerUrl = url.toLowerCase();
  const lowerHint = hint.toLowerCase();

  if (lowerUrl.includes("instagram.com") || lowerUrl.includes("instagr.am") || /\big\b|instagram/.test(lowerHint)) {
    return "instagram";
  }
  if (
    lowerUrl.includes("chat.whatsapp.com") ||
    lowerUrl.includes("wa.me") ||
    lowerUrl.includes("whatsapp.com") ||
    /\bwa\b|whatsapp|grup/.test(lowerHint)
  ) {
    return "whatsapp";
  }
  if (lowerUrl.includes("discord.gg") || lowerUrl.includes("discord.com") || lowerHint.includes("discord")) {
    return "discord";
  }
  if (
    lowerHint.includes("dashboard") ||
    lowerHint.includes("portal") ||
    /\/\/(app|dashboard|portal|panel)\./.test(lowerUrl) ||
    /\/(dashboard|portal)/.test(lowerUrl)
  ) {
    return "dashboard";
  }
  if (
    lowerHint.includes("daftar") ||
    lowerHint.includes("pendf") ||
    lowerHint.includes("registr") ||
    lowerHint.includes("form") ||
    /\/(daftar|register|registration|signup|apply|hackathon)/.test(lowerUrl) ||
    /(forms\.gle|docs\.google\.com\/forms|tally\.so|typeform\.com|lu\.ma|luma\.com|devpost\.com|dorahacks\.io|devfolio\.co|unstop\.com)/.test(
      lowerUrl
    )
  ) {
    return "register";
  }
  if (
    lowerHint.includes("guide") ||
    lowerHint.includes("panduan") ||
    lowerHint.includes("buku") ||
    lowerHint.includes("rule") ||
    /(notion\.so|notion\.site|drive\.google\.com|linktr\.ee|bit\.ly|s\.id)/.test(lowerUrl)
  ) {
    return "guidebook";
  }
  return "website";
}

export function buildSmartLink(rawUrl: string, customLabel?: string): HackathonLink | null {
  const cleaned = cleanUrl(rawUrl);
  if (!cleaned) return null;
  const kind = detectLinkKind(cleaned, customLabel || "");
  let label = customLabel?.trim() || "";

  if (!label) {
    if (kind === "website") {
      try {
        const host = new URL(cleaned).hostname.replace(/^www\./, "");
        label = host.length <= 22 ? host : LINK_KIND_LABELS[kind];
      } catch {
        label = LINK_KIND_LABELS[kind];
      }
    } else {
      label = LINK_KIND_LABELS[kind];
    }
  }

  return {
    id: makeId("lnk"),
    label,
    url: cleaned,
    kind,
  };
}

export interface ParsedNoteResult {
  name: string;
  category: string;
  status: HackathonStatus;
  links: HackathonLink[];
  notes: string;
}

const URL_REGEX = /https?:\/\/[^\s<>"{}|\\^`[\]]+/gi;

const LABEL_ONLY_LINES = new Set([
  "ig",
  "instagram",
  "wa",
  "wa grup",
  "grup wa",
  "link pendaftaran",
  "link pendfataran",
  "link pendfatarn",
  "pendaftaran",
  "daftar",
  "dashboard",
  "discord",
  "guidebook",
  "website",
  "link",
]);

/**
 * Parses messy pasted notes (Notion style, WA forward, IG caption + URLs)
 * into structured hackathon fields in one click.
 */
export function parseRawNote(raw: string): ParsedNoteResult {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const links: HackathonLink[] = [];
  const seenUrls = new Set<string>();
  const textLines: string[] = [];

  let pendingHint = "";

  for (const line of lines) {
    const matches = line.match(URL_REGEX);
    if (matches && matches.length > 0) {
      // Extract text before the URL as a hint (e.g. "wa grup : https://...")
      const prefix = line
        .replace(URL_REGEX, "")
        .replace(/[:\-–—]+/g, " ")
        .trim();
      const hint = prefix || pendingHint;
      pendingHint = "";

      for (const rawMatch of matches) {
        const cleaned = cleanUrl(rawMatch);
        if (!cleaned || seenUrls.has(cleaned)) continue;
        seenUrls.add(cleaned);
        const kind = detectLinkKind(cleaned, hint);
        const friendlyLabel =
          hint && hint.length <= 18 && !/^https?/i.test(hint)
            ? normalizeHintLabel(hint, kind)
            : LINK_KIND_LABELS[kind];
        links.push({
          id: makeId("lnk"),
          label: friendlyLabel,
          url: cleaned,
          kind,
        });
      }
    } else {
      const normalized = line.toLowerCase().replace(/[:\-]+$/g, "").trim();
      if (LABEL_ONLY_LINES.has(normalized)) {
        pendingHint = normalized;
      } else {
        pendingHint = "";
        textLines.push(line);
      }
    }
  }

  const fullLower = raw.toLowerCase();

  // Detect status from Indonesian & English cues
  let status: HackathonStatus = "not_registered";
  if (
    /(belum ada tim|cari tim|butuh tim|kurang anggota|need team|looking for team)/.test(
      fullLower
    )
  ) {
    status = "need_team";
  } else if (/(selesai|sudah submit|submitted|done|kelar)/.test(fullLower)) {
    status = "completed";
  } else if (/(sudah daftar|udah daftar|terdaftar|registered|done daftar)/.test(fullLower)) {
    status = "registered";
  }

  // Detect category
  let category = "Hackathon";
  if (/\bctf\b|capture the flag|cyber/.test(fullLower)) {
    category = "CTF";
  } else if (/\bweb3\b|blockchain|solana|ethereum|monad|defi|smart contract/.test(fullLower)) {
    category = "Web3";
  } else if (/\bai\b|machine learning|llm|agent|genai/.test(fullLower)) {
    category = "AI";
  } else if (/ui\/?ux|figma|desain|design/.test(fullLower)) {
    category = "UI/UX";
  } else if (/business|bisnis|bmc|pitching|essay|esai/.test(fullLower)) {
    category = "Bisnis";
  } else if (!/hackat?hon|hacktiv|devpost|dorahacks/.test(fullLower) && /lomba|kompetisi|competition/.test(fullLower)) {
    category = "Lomba";
  }

  // Separate name vs notes
  const nonStatusLines = textLines.filter(
    (line) =>
      !/^(sudah daftar|udah daftar|belum daftar|selesai|terdaftar)$/i.test(line.trim())
  );

  let name = nonStatusLines[0] || "";
  if (!name && links.length > 0) {
    try {
      const host = new URL(links[0].url).hostname.replace(/^www\./, "");
      name = host.split(".")[0]?.toUpperCase() || "Lomba Baru";
    } catch {
      name = "Lomba Baru";
    }
  }

  const notes = nonStatusLines.slice(1).join(" · ");

  return {
    name,
    category,
    status,
    links,
    notes,
  };
}

function normalizeHintLabel(hint: string, kind: LinkKind): string {
  const lower = hint.toLowerCase();
  if (/\big\b|instagram/.test(lower)) return "Instagram";
  if (/\bwa\b|whatsapp|grup/.test(lower)) return "WA Grup";
  if (/daftar|pendf|registr/.test(lower)) return "Pendaftaran";
  if (/dashboard|portal/.test(lower)) return "Dashboard";
  if (/discord/.test(lower)) return "Discord";
  if (/guide|panduan|rule/.test(lower)) return "Guidebook";
  return LINK_KIND_LABELS[kind];
}

export interface DeadlineInfo {
  label: string;
  formattedDate: string;
  tone: "urgent" | "soon" | "calm" | "passed";
}

export function getDeadlineInfo(dateStr?: string): DeadlineInfo | null {
  if (!dateStr) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const target = new Date(year, month, day);
  if (Number.isNaN(target.getTime())) return null;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86_400_000);

  const formattedDate = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: target.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  }).format(target);

  if (diffDays < 0) {
    return { label: "Lewat", formattedDate, tone: "passed" };
  }
  if (diffDays === 0) {
    return { label: "Hari ini!", formattedDate, tone: "urgent" };
  }
  if (diffDays === 1) {
    return { label: "Besok", formattedDate, tone: "urgent" };
  }
  if (diffDays <= 4) {
    return { label: `H-${diffDays}`, formattedDate, tone: "urgent" };
  }
  if (diffDays <= 10) {
    return { label: `H-${diffDays}`, formattedDate, tone: "soon" };
  }
  return { label: `H-${diffDays}`, formattedDate, tone: "calm" };
}

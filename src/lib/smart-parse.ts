import {
  HackathonLink,
  HackathonStatus,
  LINK_KIND_LABELS,
  LinkKind,
  TimelineStep,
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

  if (
    lowerUrl.includes("instagram.com") ||
    lowerUrl.includes("instagr.am") ||
    /\big\b|instagram/.test(lowerHint)
  ) {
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
  if (
    lowerUrl.includes("discord.gg") ||
    lowerUrl.includes("discord.com") ||
    lowerHint.includes("discord")
  ) {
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
    lowerHint.includes("guide") ||
    lowerHint.includes("panduan") ||
    lowerHint.includes("timeline") ||
    lowerHint.includes("juknis") ||
    lowerHint.includes("buku") ||
    lowerHint.includes("rule") ||
    /\/(timeline|juknis|guidebook)/.test(lowerUrl) ||
    /(notion\.so|notion\.site|drive\.google\.com|linktr\.ee|bit\.ly|s\.id)/.test(lowerUrl)
  ) {
    return "guidebook";
  }
  if (
    lowerHint.includes("daftar") ||
    lowerHint.includes("pendf") ||
    lowerHint.includes("registr") ||
    lowerHint.includes("form") ||
    /\/(daftar|register|registration|signup|apply|hackathon)/.test(lowerUrl) ||
    /(forms\.gle|docs\.google\.com\/forms|tally\.so|typeform\.com|lu\.ma|luma\.com|devpost\.com|dorahacks\.io|devfolio\.co|unstop\.com|league\.)/.test(
      lowerUrl
    )
  ) {
    return "register";
  }
  return "website";
}

export function buildSmartLink(
  rawUrl: string,
  customLabel?: string
): HackathonLink | null {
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

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  januari: 1,
  january: 1,
  feb: 2,
  februari: 2,
  february: 2,
  mar: 3,
  maret: 3,
  march: 3,
  apr: 4,
  april: 4,
  mei: 5,
  may: 5,
  jun: 6,
  juni: 6,
  june: 6,
  jul: 7,
  juli: 7,
  july: 7,
  agu: 8,
  ags: 8,
  agustus: 8,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  okt: 10,
  oktober: 10,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  des: 12,
  desember: 12,
  dec: 12,
  december: 12,
};

const MONTH_PATTERN =
  "(?:januari|january|jan|februari|february|feb|maret|march|mar|april|apr|mei|may|juni|june|jun|juli|july|jul|agustus|august|agu|ags|aug|september|sept|sep|oktober|october|okt|oct|november|nov|desember|december|des|dec)";

function toIsoDate(year: number, month: number, day: number): string | undefined {
  if (year < 2020 || year > 2035 || month < 1 || month > 12 || day < 1 || day > 31) {
    return undefined;
  }
  const mm = String(month).padStart(2, "0");
  const dd = String(day).padStart(2, "0");
  return `${year}-${mm}-${dd}`;
}

function inferYear(month: number): number {
  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth() + 1;
  // If we're in Nov/Dec and extracted month is Jan–May, assume next year
  if (curMonth >= 10 && month <= 5) return curYear + 1;
  return curYear;
}

/**
 * Extracts a YYYY-MM-DD date from an Indonesian/English date phrase.
 * When a range is found (e.g. "23 November – 25 Desember 2026"), returns the END date
 * so deadlines reflect the closing date.
 */
export function extractDateFromLine(line: string): {
  iso?: string;
  label?: string;
} {
  // 1. ISO date YYYY-MM-DD
  const isoMatch = /\b(20\d{2}-\d{2}-\d{2})\b/.exec(line);
  if (isoMatch) {
    return { iso: isoMatch[1], label: isoMatch[1] };
  }

  // 2. Date range across months: "4 Desember 2026 - 31 Januari 2027" or "23 Nov - 25 Des 2026"
  const rangeCrossMonth = new RegExp(
    `(\\d{1,2})\\s+(${MONTH_PATTERN})(?:\\s+(20\\d{2}))?\\s*(?:-|–|—|s\\/?d|hingga|sampai|to)\\s*(\\d{1,2})\\s+(${MONTH_PATTERN})(?:\\s+(20\\d{2}))?`,
    "i"
  ).exec(line);
  if (rangeCrossMonth) {
    const endDay = Number(rangeCrossMonth[4]);
    const endMonth = MONTH_MAP[rangeCrossMonth[5].toLowerCase()];
    const endYear = rangeCrossMonth[6]
      ? Number(rangeCrossMonth[6])
      : rangeCrossMonth[3]
      ? Number(rangeCrossMonth[3])
      : inferYear(endMonth);
    return {
      iso: toIsoDate(endYear, endMonth, endDay),
      label: rangeCrossMonth[0].replace(/\s+/g, " ").trim(),
    };
  }

  // 3. Same-month range: "19-20 Desember 2026" or "7–10 Jan 2027"
  const rangeSameMonth = new RegExp(
    `(\\d{1,2})\\s*(?:-|–|—|&|dan)\\s*(\\d{1,2})\\s+(${MONTH_PATTERN})(?:\\s+(20\\d{2}))?`,
    "i"
  ).exec(line);
  if (rangeSameMonth) {
    const endDay = Number(rangeSameMonth[2]);
    const month = MONTH_MAP[rangeSameMonth[3].toLowerCase()];
    const year = rangeSameMonth[4] ? Number(rangeSameMonth[4]) : inferYear(month);
    return {
      iso: toIsoDate(year, month, endDay),
      label: rangeSameMonth[0].replace(/\s+/g, " ").trim(),
    };
  }

  // 4. Single day + month (+ optional year): "25 Desember 2026" or "4 Jan 2027"
  const singleDate = new RegExp(
    `\\b(\\d{1,2})\\s+(${MONTH_PATTERN})(?:\\s+(20\\d{2}))?\\b`,
    "i"
  ).exec(line);
  if (singleDate) {
    const day = Number(singleDate[1]);
    const month = MONTH_MAP[singleDate[2].toLowerCase()];
    const year = singleDate[3] ? Number(singleDate[3]) : inferYear(month);
    return {
      iso: toIsoDate(year, month, day),
      label: singleDate[0].replace(/\s+/g, " ").trim(),
    };
  }

  return {};
}

const STAGE_KEYWORD_REGEX =
  /(pendaftaran|registrasi|daftar|proposal|pengumpulan|submit|submission|sosialisasi|technical meeting|tm\b|kelas|bootcamp|workshop|seleksi|pengumuman|semifinal|mentoring|final|pitching|demo day|awarding|deadline|batas|open reg|close reg)/i;

/**
 * Extracts structured timeline milestones & registration deadline from raw text
 * (either pasted caption/notes or fetched webpage plain text).
 */
export function extractTimelineFromText(rawText: string): {
  deadline?: string;
  timeline: TimelineStep[];
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 0 && l.length <= 220);

  const steps: TimelineStep[] = [];
  const seenKey = new Set<string>();
  let deadline: string | undefined;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const dateInfo = extractDateFromLine(line);
    if (!dateInfo.iso) continue;

    // Check if stage title is on the same line, previous line, or next line
    let title = "";
    const strippedSameLine = line
      .replace(dateInfo.label ?? "", "")
      .replace(/^[\s:•\-–—|·]+|[\s:•\-–—|·]+$/g, "")
      .trim();

    if (STAGE_KEYWORD_REGEX.test(strippedSameLine) && strippedSameLine.length <= 72) {
      title = strippedSameLine;
    } else if (
      i > 0 &&
      STAGE_KEYWORD_REGEX.test(lines[i - 1]) &&
      !extractDateFromLine(lines[i - 1]).iso &&
      lines[i - 1].length <= 72
    ) {
      title = lines[i - 1];
    } else if (
      i + 1 < lines.length &&
      STAGE_KEYWORD_REGEX.test(lines[i + 1]) &&
      !extractDateFromLine(lines[i + 1]).iso &&
      lines[i + 1].length <= 72
    ) {
      title = lines[i + 1];
    } else if (STAGE_KEYWORD_REGEX.test(line)) {
      title = strippedSameLine.slice(0, 60) || "Jadwal Lomba";
    }

    if (!title) continue;

    // Clean noisy prefixes
    title = title
      .replace(/^(tahap\s*\d+[:.\s-]*)/i, "")
      .replace(/^[\s:•\-–—|·]+|[\s:•\-–—|·]+$/g, "")
      .trim();
    if (!title || title.length < 3) continue;

    const dedupeKey = `${dateInfo.iso}|${title.toLowerCase().slice(0, 20)}`;
    if (seenKey.has(dedupeKey)) continue;
    seenKey.add(dedupeKey);

    // Detect primary registration deadline
    if (
      !deadline &&
      /(pendaftaran|registrasi|daftar|proposal|open reg|close reg|batas|deadline)/i.test(
        `${title} ${line}`
      )
    ) {
      deadline = dateInfo.iso;
    }

    steps.push({
      id: makeId("tl"),
      title: title.slice(0, 80),
      date: dateInfo.iso,
      dateLabel: dateInfo.label,
    });

    if (steps.length >= 12) break;
  }

  // Sort chronologically by date
  steps.sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));

  if (!deadline && steps.length > 0 && steps[0].date) {
    deadline = steps[0].date;
  }

  return { deadline, timeline: steps };
}

export interface ParsedNoteResult {
  name: string;
  category: string;
  status: HackathonStatus;
  deadline?: string;
  timeline: TimelineStep[];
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
 * into structured hackathon fields including dates & timeline in one click.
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

  let status: HackathonStatus = "not_registered";
  if (
    /(belum ada tim|cari tim|butuh tim|kurang anggota|need team|looking for team)/.test(
      fullLower
    )
  ) {
    status = "need_team";
  } else if (/(selesai|sudah submit|submitted|done|kelar)/.test(fullLower)) {
    status = "completed";
  } else if (
    /(sudah daftar|udah daftar|terdaftar|registered|done daftar)/.test(fullLower)
  ) {
    status = "registered";
  }

  let category = "Hackathon";
  if (/\bctf\b|capture the flag|cyber/.test(fullLower)) {
    category = "CTF";
  } else if (
    /\bweb3\b|blockchain|solana|ethereum|monad|defi|smart contract/.test(fullLower)
  ) {
    category = "Web3";
  } else if (/\bai\b|machine learning|llm|agent|genai/.test(fullLower)) {
    category = "AI";
  } else if (/ui\/?ux|figma|desain|design/.test(fullLower)) {
    category = "UI/UX";
  } else if (/business|bisnis|bmc|pitching|essay|esai/.test(fullLower)) {
    category = "Bisnis";
  } else if (
    !/hackat?hon|hacktiv|devpost|dorahacks/.test(fullLower) &&
    /lomba|kompetisi|competition/.test(fullLower)
  ) {
    category = "Lomba";
  }

  const { deadline, timeline } = extractTimelineFromText(raw);

  const nonStatusLines = textLines.filter(
    (line) =>
      !/^(sudah daftar|udah daftar|belum daftar|selesai|terdaftar)$/i.test(
        line.trim()
      )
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

  const notes = nonStatusLines.slice(1).join(" · ").slice(0, 320);

  return {
    name,
    category,
    status,
    deadline,
    timeline,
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
  if (/guide|panduan|rule|timeline|juknis/.test(lower)) return "Guidebook";
  return LINK_KIND_LABELS[kind];
}

export interface DeadlineInfo {
  label: string;
  formattedDate: string;
  diffDays: number;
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
    return { label: "Lewat", formattedDate, diffDays, tone: "passed" };
  }
  if (diffDays === 0) {
    return { label: "Hari ini!", formattedDate, diffDays, tone: "urgent" };
  }
  if (diffDays === 1) {
    return { label: "Besok", formattedDate, diffDays, tone: "urgent" };
  }
  if (diffDays <= 5) {
    return { label: `H-${diffDays}`, formattedDate, diffDays, tone: "urgent" };
  }
  if (diffDays <= 14) {
    return { label: `H-${diffDays}`, formattedDate, diffDays, tone: "soon" };
  }
  return { label: `H-${diffDays}`, formattedDate, diffDays, tone: "calm" };
}

/**
 * Finds the nearest upcoming timeline step (today or future) for a hackathon.
 */
export function getNextTimelineStep(steps?: TimelineStep[]): {
  step: TimelineStep;
  info: DeadlineInfo;
} | null {
  if (!steps || steps.length === 0) return null;
  let best: { step: TimelineStep; info: DeadlineInfo } | null = null;

  for (const step of steps) {
    if (step.done || !step.date) continue;
    const info = getDeadlineInfo(step.date);
    if (!info || info.diffDays < 0) continue;
    if (!best || info.diffDays < best.info.diffDays) {
      best = { step, info };
    }
  }
  return best;
}

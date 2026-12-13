import { cleanUrl, detectLinkKind, makeId } from "@/lib/smart-parse";
import {
  HackathonItem,
  HackathonLink,
  HackathonStatus,
  LINK_KIND_LABELS,
  LinkKind,
  TimelineStep,
} from "@/types/hackathon";

const VALID_STATUSES = new Set<HackathonStatus>([
  "not_registered",
  "need_team",
  "registered",
  "completed",
]);

const VALID_LINK_KINDS = new Set<LinkKind>([
  "register",
  "instagram",
  "whatsapp",
  "dashboard",
  "discord",
  "guidebook",
  "website",
]);

export function sanitizeLinks(rawLinks: unknown): HackathonLink[] {
  if (!Array.isArray(rawLinks)) return [];
  const results: HackathonLink[] = [];
  const seen = new Set<string>();

  for (const raw of rawLinks) {
    if (!raw || typeof raw !== "object") continue;
    const entry = raw as Partial<HackathonLink>;
    if (typeof entry.url !== "string") continue;

    const cleaned = cleanUrl(entry.url);
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);

    const kind: LinkKind =
      typeof entry.kind === "string" && VALID_LINK_KINDS.has(entry.kind as LinkKind)
        ? (entry.kind as LinkKind)
        : detectLinkKind(cleaned, typeof entry.label === "string" ? entry.label : "");

    const label =
      typeof entry.label === "string" && entry.label.trim()
        ? entry.label.trim().slice(0, 40)
        : LINK_KIND_LABELS[kind];

    results.push({
      id: typeof entry.id === "string" && entry.id.trim() ? entry.id.trim() : makeId("lnk"),
      label,
      url: cleaned,
      kind,
    });

    if (results.length >= 20) break;
  }

  return results;
}

export function sanitizeTimeline(rawTimeline: unknown): TimelineStep[] {
  if (!Array.isArray(rawTimeline)) return [];
  const results: TimelineStep[] = [];

  for (const raw of rawTimeline) {
    if (!raw || typeof raw !== "object") continue;
    const step = raw as Partial<TimelineStep>;
    const title =
      typeof step.title === "string" ? step.title.trim().slice(0, 90) : "";
    if (!title) continue;

    results.push({
      id:
        typeof step.id === "string" && step.id.trim()
          ? step.id.trim().slice(0, 48)
          : makeId("tl"),
      title,
      date: sanitizeDate(step.date),
      dateLabel:
        typeof step.dateLabel === "string" && step.dateLabel.trim()
          ? step.dateLabel.trim().slice(0, 48)
          : undefined,
      done: Boolean(step.done),
    });

    if (results.length >= 20) break;
  }

  return results;
}

export function sanitizeStatus(raw: unknown): HackathonStatus {
  if (typeof raw === "string" && VALID_STATUSES.has(raw as HackathonStatus)) {
    return raw as HackathonStatus;
  }
  return "not_registered";
}

export function sanitizeDate(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : undefined;
}

export function buildNewItem(payload: unknown): HackathonItem | null {
  if (!payload || typeof payload !== "object") return null;
  const data = payload as Partial<HackathonItem>;
  const name = typeof data.name === "string" ? data.name.trim().slice(0, 120) : "";
  if (!name) return null;

  const now = new Date().toISOString();
  const timeline = sanitizeTimeline(data.timeline);

  return {
    id:
      typeof data.id === "string" && data.id.trim()
        ? data.id.trim().slice(0, 64)
        : makeId("evt"),
    name,
    organizer:
      typeof data.organizer === "string" && data.organizer.trim()
        ? data.organizer.trim().slice(0, 80)
        : undefined,
    category:
      typeof data.category === "string" && data.category.trim()
        ? data.category.trim().slice(0, 32)
        : "Hackathon",
    status: sanitizeStatus(data.status),
    deadline: sanitizeDate(data.deadline),
    eventDate: sanitizeDate(data.eventDate),
    timeline: timeline.length > 0 ? timeline : undefined,
    links: sanitizeLinks(data.links),
    notes:
      typeof data.notes === "string" && data.notes.trim()
        ? data.notes.trim().slice(0, 600)
        : undefined,
    pinned: Boolean(data.pinned),
    createdAt: typeof data.createdAt === "string" ? data.createdAt : now,
    updatedAt: now,
  };
}

export function mergePatchItem(
  existing: HackathonItem,
  payload: unknown
): HackathonItem {
  if (!payload || typeof payload !== "object") return existing;
  const data = payload as Partial<HackathonItem>;
  const next: HackathonItem = {
    ...existing,
    updatedAt: new Date().toISOString(),
  };

  if (typeof data.name === "string" && data.name.trim()) {
    next.name = data.name.trim().slice(0, 120);
  }
  if ("organizer" in data) {
    next.organizer =
      typeof data.organizer === "string" && data.organizer.trim()
        ? data.organizer.trim().slice(0, 80)
        : undefined;
  }
  if (typeof data.category === "string" && data.category.trim()) {
    next.category = data.category.trim().slice(0, 32);
  }
  if ("status" in data) {
    next.status = sanitizeStatus(data.status);
  }
  if ("deadline" in data) {
    next.deadline = sanitizeDate(data.deadline);
  }
  if ("eventDate" in data) {
    next.eventDate = sanitizeDate(data.eventDate);
  }
  if ("timeline" in data) {
    const cleaned = sanitizeTimeline(data.timeline);
    next.timeline = cleaned.length > 0 ? cleaned : undefined;
  }
  if ("links" in data) {
    next.links = sanitizeLinks(data.links);
  }
  if ("notes" in data) {
    next.notes =
      typeof data.notes === "string" && data.notes.trim()
        ? data.notes.trim().slice(0, 600)
        : undefined;
  }
  if ("pinned" in data) {
    next.pinned = Boolean(data.pinned);
  }

  return next;
}

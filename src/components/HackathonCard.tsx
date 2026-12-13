"use client";

import { useState } from "react";
import {
  BookOpen,
  CalendarClock,
  Check,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  LayoutDashboard,
  MessageCircle,
  MessagesSquare,
  Pencil,
  Pin,
  Trash2,
} from "lucide-react";
import type { ComponentType } from "react";
import { getDeadlineInfo, getNextTimelineStep } from "@/lib/smart-parse";
import {
  HackathonItem,
  HackathonLink,
  HackathonStatus,
  LinkKind,
  STATUS_MAP,
  STATUS_OPTIONS,
} from "@/types/hackathon";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

interface HackathonCardProps {
  item: HackathonItem;
  onStatusChange: (id: string, status: HackathonStatus) => void;
  onTogglePin: (id: string) => void;
  onEdit: (item: HackathonItem) => void;
  onDelete: (id: string) => void;
  onCopyUrl: (url: string, label: string) => void;
}

const LINK_STYLE: Record<
  LinkKind,
  { icon: ComponentType<{ className?: string }>; tint: string }
> = {
  register: {
    icon: ClipboardCheck,
    tint: "tint-register",
  },
  instagram: {
    icon: InstagramIcon,
    tint: "tint-instagram",
  },
  whatsapp: {
    icon: MessageCircle,
    tint: "tint-whatsapp",
  },
  dashboard: {
    icon: LayoutDashboard,
    tint: "tint-dashboard",
  },
  discord: {
    icon: MessagesSquare,
    tint: "tint-discord",
  },
  guidebook: {
    icon: BookOpen,
    tint: "tint-guidebook",
  },
  website: {
    icon: Globe,
    tint: "tint-website",
  },
};

function badgeToneClass(tone: "urgent" | "soon" | "calm" | "passed") {
  if (tone === "urgent") return "jelly-badge-rose";
  if (tone === "soon") return "jelly-badge-amber";
  if (tone === "passed") return "jelly-badge-neutral opacity-75";
  return "jelly-badge-mint";
}

export function HackathonCard({
  item,
  onStatusChange,
  onTogglePin,
  onEdit,
  onDelete,
  onCopyUrl,
}: HackathonCardProps) {
  const [statusOpen, setStatusOpen] = useState(false);
  const [timelineOpen, setTimelineOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [copiedLinkId, setCopiedLinkId] = useState<string | null>(null);

  const statusMeta = STATUS_MAP[item.status] ?? STATUS_MAP.not_registered;
  const deadline = getDeadlineInfo(item.deadline);
  const timeline = item.timeline ?? [];
  const nextStep = getNextTimelineStep(timeline);

  const handleCopy = (link: HackathonLink) => {
    onCopyUrl(link.url, link.label);
    setCopiedLinkId(link.id);
    window.setTimeout(() => {
      setCopiedLinkId((prev) => (prev === link.id ? null : prev));
    }, 1500);
  };

  return (
    <article className="liquid-glass jelly-card p-5 sm:p-6 flex flex-col gap-4">
      <div className="relative z-10 flex flex-col gap-3.5 h-full">
        {/* Top Metadata + Quick Actions */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11.5px] font-medium jelly-badge-neutral">
              {item.category}
            </span>

            {deadline && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold font-mono-num ${badgeToneClass(
                  deadline.tone
                )}`}
                title={`Deadline pendaftaran: ${deadline.formattedDate}`}
              >
                <CalendarClock className="w-3 h-3 shrink-0" />
                <span>Daftar: {deadline.formattedDate}</span>
                <span>· {deadline.label}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => onTogglePin(item.id)}
              aria-label={item.pinned ? "Lepas pin" : "Sematkan ke atas"}
              title={item.pinned ? "Lepas pin" : "Pin ke atas"}
              className={`jelly-interactive h-8 w-8 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                item.pinned
                  ? "jelly-badge-accent"
                  : "jelly-btn-glass text-[var(--ink-secondary)]"
              }`}
            >
              <Pin
                className={`w-3.5 h-3.5 ${item.pinned ? "fill-current" : ""}`}
              />
            </button>

            <button
              type="button"
              onClick={() => onEdit(item)}
              aria-label="Edit lomba"
              title="Edit lomba"
              className="jelly-interactive jelly-btn-glass h-8 w-8 rounded-full flex items-center justify-center text-[var(--ink-secondary)] cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>

            {confirmDelete ? (
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                onBlur={() => setConfirmDelete(false)}
                className="jelly-interactive jelly-badge-rose h-8 px-2.5 rounded-full text-[11.5px] font-semibold cursor-pointer whitespace-nowrap"
              >
                Hapus?
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label="Hapus lomba"
                title="Hapus lomba"
                className="jelly-interactive jelly-btn-glass h-8 w-8 rounded-full flex items-center justify-center text-[var(--ink-secondary)] hover:text-rose-600 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Title & 1-Tap Status Switcher */}
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-[17px] sm:text-[18px] font-semibold tracking-[-0.02em] leading-snug text-[var(--ink-primary)] break-words">
                {item.name}
              </h2>
              {item.organizer && (
                <p className="text-[12.5px] text-[var(--ink-secondary)] mt-0.5 truncate">
                  {item.organizer}
                </p>
              )}
            </div>

            {/* 1-Tap Status Pill */}
            <button
              type="button"
              onClick={() => setStatusOpen((v) => !v)}
              aria-expanded={statusOpen}
              className={`jelly-interactive shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold cursor-pointer whitespace-nowrap ${statusMeta.badgeClass}`}
              title="Klik untuk ganti status pendaftaran"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
              <span>{statusMeta.label}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 opacity-75 transition-transform duration-200 ${
                  statusOpen ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>

          {/* Inline 1-Tap Status Picker */}
          {statusOpen && (
            <div className="liquid-well rounded-2xl p-1.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5 animate-jelly-pop">
              {STATUS_OPTIONS.map((opt) => {
                const active = opt.value === item.status;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onStatusChange(item.id, opt.value);
                      setStatusOpen(false);
                    }}
                    className={`jelly-interactive rounded-xl px-2.5 py-2 text-[12px] font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? "liquid-tab-bubble text-[var(--ink-primary)] font-semibold"
                        : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${opt.dotClass}`} />
                    <span>{opt.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Collapsible Timeline & Next Milestone Strip */}
        {timeline.length > 0 && (
          <div className="liquid-subcard overflow-hidden">
            <button
              type="button"
              onClick={() => setTimelineOpen((v) => !v)}
              aria-expanded={timelineOpen}
              className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-white/25 transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Clock className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                {nextStep ? (
                  <div className="flex items-center gap-1.5 min-w-0 text-[12.5px]">
                    <span className="font-semibold text-[var(--ink-primary)] truncate">
                      {nextStep.step.title}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold font-mono-num ${badgeToneClass(
                        nextStep.info.tone
                      )}`}
                    >
                      {nextStep.info.label}
                    </span>
                  </div>
                ) : (
                  <span className="text-[12.5px] font-medium text-[var(--ink-primary)]">
                    Timeline ({timeline.length} tahap)
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0 text-[11.5px] text-[var(--ink-tertiary)]">
                <span className="hidden sm:inline font-mono-num">
                  {timeline.length} tahap
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    timelineOpen ? "rotate-180" : ""
                  }`}
                />
              </div>
            </button>

            {timelineOpen && (
              <div className="px-3.5 pb-3 pt-1 border-t liquid-divider space-y-2.5">
                {timeline.map((step, idx) => {
                  const info = getDeadlineInfo(step.date);
                  const isNext = nextStep?.step.id === step.id;
                  const isPassed = Boolean(step.done) || info?.tone === "passed";

                  return (
                    <div key={step.id} className="relative flex items-start gap-2.5">
                      {/* Vertical connector line */}
                      {idx < timeline.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="absolute left-[5px] top-3.5 bottom-[-12px] w-px bg-black/10 dark:bg-white/10"
                        />
                      )}

                      {/* Status dot */}
                      <span
                        className={`mt-1.5 h-2.5 w-2.5 rounded-full shrink-0 ${
                          isNext
                            ? "bg-[var(--accent)] ring-4 ring-[var(--accent)]/20"
                            : isPassed
                            ? "bg-teal-500/70"
                            : "bg-slate-400/50"
                        }`}
                      />

                      <div className="min-w-0 flex-1 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                        <span
                          className={`text-[12.5px] leading-snug ${
                            isNext
                              ? "font-semibold text-[var(--ink-primary)]"
                              : isPassed
                              ? "text-[var(--ink-tertiary)] line-through"
                              : "text-[var(--ink-secondary)]"
                          }`}
                        >
                          {step.title}
                        </span>
                        <span className="text-[11.5px] font-mono-num text-[var(--ink-tertiary)] whitespace-nowrap">
                          {step.dateLabel || info?.formattedDate || "TBD"}
                          {info && !isPassed && (
                            <span className="ml-1 font-semibold text-[var(--accent)]">
                              ({info.label})
                            </span>
                          )}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Notes Cushion */}
        {item.notes && (
          <p className="text-[13px] leading-relaxed text-[var(--ink-secondary)]">
            {item.notes}
          </p>
        )}

        {/* Quick-Open Link Pills */}
        {item.links.length > 0 ? (
          <div className="flex flex-wrap gap-2 mt-auto pt-1">
            {item.links.map((link) => {
              const style = LINK_STYLE[link.kind] ?? LINK_STYLE.website;
              const Icon = style.icon;
              const isCopied = copiedLinkId === link.id;

              return (
                <div
                  key={link.id}
                  className="inline-flex items-center rounded-full jelly-btn-glass p-0.5 max-w-full"
                >
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="jelly-interactive inline-flex items-center gap-1.5 pl-2.5 pr-2 py-1 text-[12.5px] font-medium text-[var(--ink-primary)] min-w-0"
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${style.tint}`} />
                    <span className="truncate max-w-[150px] sm:max-w-[180px]">
                      {link.label}
                    </span>
                    <ExternalLink className="w-3 h-3 opacity-45 shrink-0" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleCopy(link)}
                    aria-label={`Salin link ${link.label}`}
                    title={`Salin link ${link.label}`}
                    className="jelly-interactive h-6 w-6 rounded-full flex items-center justify-center text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)] cursor-pointer shrink-0 mr-0.5"
                  >
                    {isCopied ? (
                      <Check className="w-3 h-3 text-teal-600" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-auto pt-1">
            <button
              type="button"
              onClick={() => onEdit(item)}
              className="text-[12px] text-[var(--ink-tertiary)] hover:text-[var(--accent)] cursor-pointer transition-colors"
            >
              + Tambah link pendaftaran atau IG
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

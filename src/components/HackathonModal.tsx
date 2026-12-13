"use client";

import { FormEvent, useEffect, useState } from "react";
import {
  CalendarClock,
  ClipboardPaste,
  Link2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { buildSmartLink, makeId, parseRawNote } from "@/lib/smart-parse";
import {
  CATEGORY_PRESETS,
  HackathonItem,
  HackathonLink,
  HackathonStatus,
  STATUS_OPTIONS,
  TimelineStep,
} from "@/types/hackathon";

export interface HackathonFormPayload {
  name: string;
  organizer?: string;
  category: string;
  status: HackathonStatus;
  deadline?: string;
  timeline?: TimelineStep[];
  links: HackathonLink[];
  notes?: string;
  pinned?: boolean;
}

interface HackathonModalProps {
  open: boolean;
  initialItem: HackathonItem | null;
  onClose: () => void;
  onSubmit: (payload: HackathonFormPayload) => Promise<void> | void;
}

export function HackathonModal({
  open,
  initialItem,
  onClose,
  onSubmit,
}: HackathonModalProps) {
  const isEditing = Boolean(initialItem);
  const [mode, setMode] = useState<"form" | "paste">("form");

  const [name, setName] = useState("");
  const [organizer, setOrganizer] = useState("");
  const [category, setCategory] = useState<string>("Hackathon");
  const [status, setStatus] = useState<HackathonStatus>("not_registered");
  const [deadline, setDeadline] = useState("");
  const [notes, setNotes] = useState("");
  const [links, setLinks] = useState<HackathonLink[]>([]);
  const [timeline, setTimeline] = useState<TimelineStep[]>([]);
  const [pinned, setPinned] = useState(false);

  const [linkInput, setLinkInput] = useState("");
  const [linkLabelInput, setLinkLabelInput] = useState("");
  const [linkError, setLinkError] = useState("");
  const [extracting, setExtracting] = useState(false);

  const [stepTitleInput, setStepTitleInput] = useState("");
  const [stepDateInput, setStepDateInput] = useState("");
  const [stepLabelInput, setStepLabelInput] = useState("");

  const [rawPaste, setRawPaste] = useState("");
  const [pasteNotice, setPasteNotice] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setMode("form");
    setRawPaste("");
    setPasteNotice("");
    setLinkInput("");
    setLinkLabelInput("");
    setLinkError("");
    setExtracting(false);
    setStepTitleInput("");
    setStepDateInput("");
    setStepLabelInput("");
    setFormError("");
    setSaving(false);

    if (initialItem) {
      setName(initialItem.name);
      setOrganizer(initialItem.organizer ?? "");
      setCategory(initialItem.category || "Hackathon");
      setStatus(initialItem.status);
      setDeadline(initialItem.deadline ?? "");
      setNotes(initialItem.notes ?? "");
      setLinks(initialItem.links ?? []);
      setTimeline(initialItem.timeline ?? []);
      setPinned(Boolean(initialItem.pinned));
    } else {
      setName("");
      setOrganizer("");
      setCategory("Hackathon");
      setStatus("not_registered");
      setDeadline("");
      setNotes("");
      setLinks([]);
      setTimeline([]);
      setPinned(false);
    }
  }, [open, initialItem]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleAddLink = () => {
    if (!linkInput.trim()) return;
    const built = buildSmartLink(linkInput, linkLabelInput);
    if (!built) {
      setLinkError("Link tidak valid. Contoh: https://instagram.com/p/...");
      return;
    }
    setLinkError("");
    setLinks((prev) => {
      if (prev.some((l) => l.url === built.url)) return prev;
      return [...prev, built];
    });
    setLinkInput("");
    setLinkLabelInput("");
  };

  const handleAutoExtract = async () => {
    const targetUrl =
      linkInput.trim() ||
      links.find((l) => l.kind === "register" || l.kind === "website")?.url ||
      links[0]?.url ||
      "";
    if (!targetUrl) {
      setLinkError("Tempel link website atau IG lomba dulu buat dicek otomatis.");
      return;
    }

    setExtracting(true);
    setLinkError("");
    setPasteNotice("");

    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl }),
      });
      const data = (await res.json()) as {
        error?: string;
        name?: string;
        organizer?: string;
        deadline?: string;
        timeline?: TimelineStep[];
        links?: HackathonLink[];
        notes?: string;
      };

      if (!res.ok) {
        setLinkError(data.error || "Gagal membaca info link tersebut.");
        return;
      }

      if (data.name && !name.trim()) setName(data.name);
      if (data.organizer && !organizer.trim()) setOrganizer(data.organizer);
      if (data.deadline) setDeadline(data.deadline);
      if (data.notes && !notes.trim()) setNotes(data.notes);

      if (Array.isArray(data.links) && data.links.length > 0) {
        setLinks((prev) => {
          const merged = [...prev];
          for (const nl of data.links!) {
            if (!merged.some((e) => e.url === nl.url)) merged.push(nl);
          }
          return merged;
        });
        setLinkInput("");
        setLinkLabelInput("");
      }

      if (Array.isArray(data.timeline) && data.timeline.length > 0) {
        setTimeline((prev) => (prev.length > 0 ? prev : data.timeline!));
      }

      const foundSummary = [
        data.deadline ? `deadline ${data.deadline}` : null,
        data.timeline && data.timeline.length > 0
          ? `${data.timeline.length} tahap timeline`
          : null,
        data.links && data.links.length > 0 ? `${data.links.length} link` : null,
      ]
        .filter(Boolean)
        .join(", ");

      setPasteNotice(
        foundSummary
          ? `Berhasil ambil info otomatis: ${foundSummary}.`
          : "Link berhasil ditambahkan. Jika jadwal ada di gambar slide IG, kamu bisa lengkapi manual di bawah."
      );
    } catch {
      setLinkError("Koneksi gagal saat mengecek link.");
    } finally {
      setExtracting(false);
    }
  };

  const handleAddTimelineStep = () => {
    const title = stepTitleInput.trim();
    if (!title) return;
    setTimeline((prev) => [
      ...prev,
      {
        id: makeId("tl"),
        title: title.slice(0, 90),
        date: stepDateInput || undefined,
        dateLabel: stepLabelInput.trim() || undefined,
      },
    ]);
    setStepTitleInput("");
    setStepDateInput("");
    setStepLabelInput("");
  };

  const handleRemoveTimelineStep = (id: string) => {
    setTimeline((prev) => prev.filter((s) => s.id !== id));
  };

  const handleRemoveLink = (id: string) => {
    setLinks((prev) => prev.filter((l) => l.id !== id));
  };

  const handleUpdateLinkLabel = (id: string, nextLabel: string) => {
    setLinks((prev) =>
      prev.map((l) => (l.id === id ? { ...l, label: nextLabel } : l))
    );
  };

  const handleParsePaste = () => {
    if (!rawPaste.trim()) return;
    const parsed = parseRawNote(rawPaste);
    if (parsed.name) setName(parsed.name);
    setCategory(parsed.category);
    setStatus(parsed.status);
    if (parsed.deadline) setDeadline(parsed.deadline);
    if (parsed.timeline.length > 0) {
      setTimeline(parsed.timeline);
    }
    if (parsed.links.length > 0) {
      setLinks((prev) => {
        const merged = [...prev];
        for (const nl of parsed.links) {
          if (!merged.some((existing) => existing.url === nl.url)) {
            merged.push(nl);
          }
        }
        return merged;
      });
    }
    if (parsed.notes) {
      setNotes((prev) => (prev ? `${prev} · ${parsed.notes}` : parsed.notes));
    }
    setPasteNotice(
      `Terdeteksi ${parsed.links.length} link${
        parsed.timeline.length > 0
          ? `, ${parsed.timeline.length} jadwal timeline`
          : ""
      }${parsed.deadline ? `, deadline ${parsed.deadline}` : ""}. Cek sebentar lalu Simpan!`
    );
    setMode("form");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Isi nama hackathon atau lomba dulu ya.");
      return;
    }

    let finalLinks = [...links];
    if (linkInput.trim()) {
      const autoBuilt = buildSmartLink(linkInput, linkLabelInput);
      if (autoBuilt && !finalLinks.some((l) => l.url === autoBuilt.url)) {
        finalLinks = [...finalLinks, autoBuilt];
      }
    }

    let finalTimeline = [...timeline];
    if (stepTitleInput.trim()) {
      finalTimeline = [
        ...finalTimeline,
        {
          id: makeId("tl"),
          title: stepTitleInput.trim().slice(0, 90),
          date: stepDateInput || undefined,
          dateLabel: stepLabelInput.trim() || undefined,
        },
      ];
    }

    setSaving(true);
    setFormError("");
    try {
      await onSubmit({
        name: trimmedName,
        organizer: organizer.trim() || undefined,
        category,
        status,
        deadline: deadline || undefined,
        timeline: finalTimeline.length > 0 ? finalTimeline : undefined,
        links: finalLinks,
        notes: notes.trim() || undefined,
        pinned,
      });
      onClose();
    } catch {
      setFormError("Gagal menyimpan. Coba sekali lagi.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0B0F1F]/40 backdrop-blur-[6px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onClick={(e) => e.stopPropagation()}
        className="liquid-glass animate-jelly-pop w-full sm:max-w-[580px] max-h-[92dvh] flex flex-col rounded-b-none sm:rounded-[26px] overflow-hidden"
      >
        {/* Header */}
        <div className="relative z-10 flex items-center justify-between gap-3 px-5 pt-5 pb-3 border-b liquid-divider">
          <div className="min-w-0">
            <h2
              id="modal-title"
              className="text-[18px] font-semibold tracking-tight text-[var(--ink-primary)]"
            >
              {isEditing ? "Edit Lomba & Timeline" : "Tambah Lomba Baru"}
            </h2>
            <p className="text-[12.5px] text-[var(--ink-secondary)]">
              {isEditing
                ? "Perbarui status, deadline, timeline, atau link"
                : "Tempel link IG/web buat cek otomatis, atau isi cepat"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="jelly-interactive jelly-btn-glass h-9 w-9 rounded-full flex items-center justify-center text-[var(--ink-secondary)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher (only on Create) */}
        {!isEditing && (
          <div className="relative z-10 px-5 pt-3">
            <div className="liquid-well rounded-full p-1 grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setMode("form")}
                className={`jelly-interactive rounded-full py-1.5 text-[12.5px] font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                  mode === "form"
                    ? "liquid-tab-bubble text-[var(--ink-primary)] font-semibold"
                    : "text-[var(--ink-secondary)]"
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Form Cepat</span>
              </button>
              <button
                type="button"
                onClick={() => setMode("paste")}
                className={`jelly-interactive rounded-full py-1.5 text-[12.5px] font-medium flex items-center justify-center gap-1.5 cursor-pointer ${
                  mode === "paste"
                    ? "liquid-tab-bubble text-[var(--ink-primary)] font-semibold"
                    : "text-[var(--ink-secondary)]"
                }`}
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>Tempel Catatan</span>
              </button>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="relative z-10 overflow-y-auto px-5 py-4 space-y-4">
          {mode === "paste" ? (
            <div className="space-y-3">
              <div className="liquid-subcard p-3.5 text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">
                Tempel caption <strong>Instagram</strong>, pesan{" "}
                <strong>WhatsApp</strong>, atau catatan <strong>Notion</strong>.
                Link, status daftar, tanggal deadline, dan tahap timeline
                otomatis diekstrak.
              </div>

              <textarea
                value={rawPaste}
                onChange={(e) => setRawPaste(e.target.value)}
                rows={7}
                placeholder={`Contoh:\nTech League GDGoC IPB\nRegistrasi: 7 Des 2026 - 4 Jan 2027\nPengumpulan karya: 6 Jan 2027\nFinal: 17 Jan 2027\nig : https://www.instagram.com/p/...\nhttps://league.gdgocipb.com/`}
                className="liquid-input w-full rounded-2xl px-3.5 py-3 text-[13.5px] leading-relaxed resize-none"
              />

              <button
                type="button"
                onClick={handleParsePaste}
                disabled={!rawPaste.trim()}
                className="jelly-interactive jelly-btn-primary w-full rounded-full py-3 px-5 text-[14px] font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
              >
                <Sparkles className="w-4 h-4 relative z-10" />
                <span className="relative z-10">Deteksi & Isi Form Otomatis</span>
              </button>
            </div>
          ) : (
            <form id="hackathon-form" onSubmit={handleSubmit} className="space-y-4">
              {pasteNotice && (
                <div className="jelly-badge-mint rounded-2xl px-3.5 py-2.5 text-[12.5px] font-medium">
                  {pasteNotice}
                </div>
              )}

              {formError && (
                <div className="jelly-badge-rose rounded-2xl px-3.5 py-2.5 text-[12.5px] font-medium">
                  {formError}
                </div>
              )}

              {/* Smart Link + Auto-Check Info/Timeline */}
              <div className="space-y-2">
                <label
                  htmlFor="hack-link-url"
                  className="text-[12.5px] font-semibold text-[var(--ink-primary)] flex items-center gap-1.5"
                >
                  <Link2 className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span>Link Lomba / IG (bisa cek deadline & timeline otomatis)</span>
                </label>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="hack-link-url"
                    type="text"
                    value={linkInput}
                    onChange={(e) => {
                      setLinkInput(e.target.value);
                      if (linkError) setLinkError("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddLink();
                      }
                    }}
                    placeholder="Tempel link IG, pendaftaran, atau website..."
                    className="liquid-input flex-1 rounded-2xl px-3.5 py-2.5 text-[13.5px]"
                  />
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleAutoExtract()}
                      disabled={extracting}
                      title="Cek otomatis judul, deadline, & timeline dari link IG atau website"
                      className="jelly-interactive jelly-badge-accent rounded-2xl px-3 py-2.5 text-[12.5px] font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-55"
                    >
                      {extracting ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Wand2 className="w-3.5 h-3.5" />
                      )}
                      <span>{extracting ? "Cek..." : "Cek Info"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleAddLink}
                      className="jelly-interactive jelly-btn-glass rounded-2xl px-3 py-2.5 text-[12.5px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Link</span>
                    </button>
                  </div>
                </div>

                {linkError && (
                  <p className="text-[12px] text-rose-600">{linkError}</p>
                )}

                {links.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {links.map((lnk) => (
                      <div
                        key={lnk.id}
                        className="liquid-subcard px-3 py-2 flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={lnk.label}
                          onChange={(e) =>
                            handleUpdateLinkLabel(lnk.id, e.target.value)
                          }
                          aria-label="Label link"
                          className="bg-transparent text-[12.5px] font-semibold text-[var(--ink-primary)] w-28 shrink-0 focus:outline-none border-b border-transparent focus:border-[var(--accent)]"
                        />
                        <span className="text-[12px] text-[var(--ink-tertiary)] truncate flex-1 font-mono-num">
                          {lnk.url.replace(/^https?:\/\//, "")}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveLink(lnk.id)}
                          aria-label="Hapus link"
                          className="text-[var(--ink-tertiary)] hover:text-rose-600 p-1 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Name */}
              <div className="space-y-1.5">
                <label
                  htmlFor="hack-name"
                  className="text-[12.5px] font-semibold text-[var(--ink-primary)]"
                >
                  Nama Hackathon / Lomba *
                </label>
                <input
                  id="hack-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Misal: IBM SkillsBuild Hackathon, Tech League..."
                  className="liquid-input w-full rounded-2xl px-3.5 py-2.5 text-[14px]"
                />
              </div>

              {/* Status 1-Tap Chips */}
              <div className="space-y-1.5">
                <span className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
                  Status Pendaftaran
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {STATUS_OPTIONS.map((opt) => {
                    const active = status === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setStatus(opt.value)}
                        className={`jelly-tile rounded-2xl px-3 py-2.5 text-left flex items-center gap-2 cursor-pointer transition-all ${
                          active
                            ? `${opt.badgeClass} ring-2 ring-[var(--accent)]/35`
                            : "liquid-subcard text-[var(--ink-secondary)]"
                        }`}
                      >
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${opt.dotClass}`}
                        />
                        <span className="text-[13px] font-semibold leading-tight">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Deadline + Organizer */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="hack-deadline"
                    className="text-[12.5px] font-semibold text-[var(--ink-primary)] flex items-center gap-1.5"
                  >
                    <CalendarClock className="w-3.5 h-3.5 text-[var(--accent)]" />
                    <span>Deadline Pendaftaran</span>
                  </label>
                  <input
                    id="hack-deadline"
                    type="date"
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="liquid-input w-full rounded-2xl px-3.5 py-2.5 text-[13.5px] font-mono-num"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="hack-org"
                    className="text-[12.5px] font-semibold text-[var(--ink-primary)]"
                  >
                    Penyelenggara (opsional)
                  </label>
                  <input
                    id="hack-org"
                    type="text"
                    value={organizer}
                    onChange={(e) => setOrganizer(e.target.value)}
                    placeholder="Misal: Hacktiv8, UPNVJT, GDGoC IPB"
                    className="liquid-input w-full rounded-2xl px-3.5 py-2.5 text-[13.5px]"
                  />
                </div>
              </div>

              {/* Timeline Stages Builder */}
              <div className="space-y-2">
                <span className="text-[12.5px] font-semibold text-[var(--ink-primary)] block">
                  Timeline Tahapan (opsional)
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={stepTitleInput}
                    onChange={(e) => setStepTitleInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddTimelineStep();
                      }
                    }}
                    placeholder="Nama tahap (mis: Submit Karya, Final)"
                    className="liquid-input sm:col-span-6 rounded-2xl px-3 py-2 text-[13px]"
                  />
                  <input
                    type="date"
                    value={stepDateInput}
                    onChange={(e) => setStepDateInput(e.target.value)}
                    aria-label="Tanggal tahap"
                    className="liquid-input sm:col-span-4 rounded-2xl px-3 py-2 text-[12.5px] font-mono-num"
                  />
                  <button
                    type="button"
                    onClick={handleAddTimelineStep}
                    className="jelly-interactive jelly-btn-glass sm:col-span-2 rounded-2xl py-2 px-3 text-[12.5px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tahap</span>
                  </button>
                </div>

                {timeline.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {timeline.map((step) => (
                      <div
                        key={step.id}
                        className="liquid-subcard px-3 py-2 flex items-center justify-between gap-2 text-[12.5px]"
                      >
                        <span className="font-medium text-[var(--ink-primary)] truncate">
                          {step.title}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono-num text-[11.5px] text-[var(--ink-tertiary)]">
                            {step.dateLabel || step.date || "TBD"}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemoveTimelineStep(step.id)}
                            aria-label={`Hapus tahap ${step.title}`}
                            className="text-[var(--ink-tertiary)] hover:text-rose-600 p-0.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Category Chips */}
              <div className="space-y-1.5">
                <span className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
                  Kategori
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_PRESETS.map((cat) => {
                    const active = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={`jelly-interactive rounded-full px-3 py-1 text-[12px] font-medium cursor-pointer ${
                          active
                            ? "jelly-badge-accent font-semibold"
                            : "jelly-btn-glass text-[var(--ink-secondary)]"
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-1.5">
                <label
                  htmlFor="hack-notes"
                  className="text-[12.5px] font-semibold text-[var(--ink-primary)]"
                >
                  Catatan Singkat (opsional)
                </label>
                <textarea
                  id="hack-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Misal: butuh 1 frontend, biaya pendaftaran, total hadiah..."
                  className="liquid-input w-full rounded-2xl px-3.5 py-2.5 text-[13.5px] resize-none"
                />
              </div>
            </form>
          )}
        </div>

        {/* Sticky Footer */}
        {mode === "form" && (
          <div className="relative z-10 flex items-center justify-end gap-2.5 px-5 py-4 border-t liquid-divider">
            <button
              type="button"
              onClick={onClose}
              className="jelly-interactive jelly-btn-glass rounded-full px-4 py-2.5 text-[13.5px] font-medium cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              form="hackathon-form"
              disabled={saving}
              className="jelly-interactive jelly-btn-primary rounded-full px-6 py-2.5 text-[13.5px] font-semibold cursor-pointer disabled:opacity-60"
            >
              <span className="relative z-10">
                {saving
                  ? "Menyimpan..."
                  : isEditing
                  ? "Simpan Perubahan"
                  : "Simpan Lomba"}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

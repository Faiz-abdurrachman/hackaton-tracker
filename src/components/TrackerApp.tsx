"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  Cloud,
  CloudOff,
  ExternalLink,
  LayoutGrid,
  Moon,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Sun,
  Trophy,
  X,
} from "lucide-react";
import { BackupModal } from "@/components/BackupModal";
import { HackathonCard } from "@/components/HackathonCard";
import {
  HackathonFormPayload,
  HackathonModal,
} from "@/components/HackathonModal";
import { LiquidBackdrop } from "@/components/LiquidBackdrop";
import { getDeadlineInfo, makeId } from "@/lib/smart-parse";
import {
  HackathonItem,
  HackathonStatus,
  STATUS_MAP,
} from "@/types/hackathon";

type FilterTab = "all" | HackathonStatus;
type ViewMode = "cards" | "timeline";

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "not_registered", label: "Belum Daftar" },
  { id: "need_team", label: "Cari Tim" },
  { id: "registered", label: "Sudah Daftar" },
  { id: "completed", label: "Selesai" },
];

const LOCAL_CACHE_KEY = "hacktrack_items_v1";
const THEME_KEY = "hacktrack_theme";

interface MasterTimelineEntry {
  key: string;
  item: HackathonItem;
  stepTitle: string;
  date?: string;
  dateLabel?: string;
  isRegistrationDeadline: boolean;
  deadlineInfo: ReturnType<typeof getDeadlineInfo>;
}

interface TrackerAppProps {
  initialItems: HackathonItem[];
  initialStorageMode: "gist" | "local";
  initialUpdatedAt: string;
}

function toneBadgeClass(tone?: "urgent" | "soon" | "calm" | "passed") {
  if (tone === "urgent") return "jelly-badge-rose";
  if (tone === "soon") return "jelly-badge-amber";
  if (tone === "passed") return "jelly-badge-neutral opacity-75";
  return "jelly-badge-mint";
}

export function TrackerApp({
  initialItems,
  initialStorageMode,
  initialUpdatedAt,
}: TrackerAppProps) {
  const [items, setItems] = useState<HackathonItem[]>(initialItems);
  const [storageMode, setStorageMode] = useState<"gist" | "local">(
    initialStorageMode
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(
    initialUpdatedAt
  );
  const [syncState, setSyncState] = useState<
    "idle" | "syncing" | "saving" | "error"
  >("idle");

  const [viewMode, setViewMode] = useState<ViewMode>("cards");
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [query, setQuery] = useState("");
  const [dark, setDark] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<HackathonItem | null>(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  }, []);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark-liquid"));
  }, []);

  useEffect(() => {
    if (initialStorageMode !== "local") {
      try {
        localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(initialItems));
      } catch {
        // ignore quota errors
      }
      return;
    }
    try {
      const saved = localStorage.getItem(LOCAL_CACHE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as HackathonItem[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setItems(parsed);
        }
      }
    } catch {
      // ignore parse errors
    }
  }, [initialItems, initialStorageMode]);

  const persistLocalCache = useCallback((next: HackathonItem[]) => {
    try {
      localStorage.setItem(LOCAL_CACHE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }, []);

  const refreshFromCloud = useCallback(
    async (silent = false) => {
      setSyncState("syncing");
      try {
        const res = await fetch("/api/hackathons", { cache: "no-store" });
        if (!res.ok) throw new Error("fetch failed");
        const data = (await res.json()) as {
          items?: HackathonItem[];
          updatedAt?: string;
          storageMode?: "gist" | "local";
        };
        if (data.storageMode === "gist" && Array.isArray(data.items)) {
          setItems(data.items);
          persistLocalCache(data.items);
          setStorageMode("gist");
          if (data.updatedAt) setLastSyncedAt(data.updatedAt);
        }
        setSyncState("idle");
        if (!silent) showToast("Data terbaru berhasil disinkronkan");
      } catch {
        setSyncState("error");
        if (!silent) showToast("Gagal menyinkronkan, coba sebentar lagi");
      }
    },
    [persistLocalCache, showToast]
  );

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible" && storageMode === "gist") {
        void refreshFromCloud(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [refreshFromCloud, storageMode]);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark-liquid", next);
    try {
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {
      // ignore
    }
  };

  // Stats
  const stats = useMemo(() => {
    let notRegistered = 0;
    let needTeam = 0;
    let registered = 0;
    let completed = 0;

    for (const item of items) {
      if (item.status === "not_registered") notRegistered++;
      else if (item.status === "need_team") needTeam++;
      else if (item.status === "registered") registered++;
      else if (item.status === "completed") completed++;
    }

    return {
      total: items.length,
      notRegistered,
      needTeam,
      registered,
      completed,
    };
  }, [items]);

  // Filtered & sorted cards
  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = items.filter((item) => {
      if (activeTab !== "all" && item.status !== activeTab) return false;
      if (!q) return true;
      const haystack = [
        item.name,
        item.organizer ?? "",
        item.category,
        item.notes ?? "",
        ...(item.timeline ?? []).map((t) => `${t.title} ${t.dateLabel ?? ""}`),
        ...item.links.map((l) => `${l.label} ${l.url}`),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });

    return [...filtered].sort((a, b) => {
      if (activeTab === "all") {
        const aDone = a.status === "completed" ? 1 : 0;
        const bDone = b.status === "completed" ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
      }
      const aPin = a.pinned ? 1 : 0;
      const bPin = b.pinned ? 1 : 0;
      if (aPin !== bPin) return bPin - aPin;

      if (a.deadline && b.deadline && a.deadline !== b.deadline) {
        return a.deadline.localeCompare(b.deadline);
      }

      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [items, activeTab, query]);

  // Master chronological timeline across all visible competitions
  const masterTimeline = useMemo(() => {
    const upcoming: MasterTimelineEntry[] = [];
    const tbd: MasterTimelineEntry[] = [];
    const passed: MasterTimelineEntry[] = [];

    for (const item of visibleItems) {
      if (item.status === "completed") continue;
      const steps = item.timeline ?? [];

      if (steps.length > 0) {
        let hasDeadlineStep = false;
        for (const step of steps) {
          const isReg =
            Boolean(item.deadline && step.date === item.deadline) ||
            /(daftar|registrasi|proposal)/i.test(step.title);
          if (item.deadline && step.date === item.deadline) {
            hasDeadlineStep = true;
          }
          const info = getDeadlineInfo(step.date);
          const entry: MasterTimelineEntry = {
            key: `${item.id}-${step.id}`,
            item,
            stepTitle: step.title,
            date: step.date,
            dateLabel: step.dateLabel,
            isRegistrationDeadline: isReg,
            deadlineInfo: info,
          };
          if (!info) tbd.push(entry);
          else if (info.diffDays < 0 || step.done) passed.push(entry);
          else upcoming.push(entry);
        }

        if (item.deadline && !hasDeadlineStep) {
          const info = getDeadlineInfo(item.deadline);
          const entry: MasterTimelineEntry = {
            key: `${item.id}-deadline`,
            item,
            stepTitle: "Deadline Pendaftaran",
            date: item.deadline,
            isRegistrationDeadline: true,
            deadlineInfo: info,
          };
          if (info && info.diffDays >= 0) upcoming.push(entry);
          else if (info) passed.push(entry);
        }
      } else if (item.deadline) {
        const info = getDeadlineInfo(item.deadline);
        const entry: MasterTimelineEntry = {
          key: `${item.id}-deadline`,
          item,
          stepTitle: "Deadline Pendaftaran",
          date: item.deadline,
          isRegistrationDeadline: true,
          deadlineInfo: info,
        };
        if (info && info.diffDays >= 0) upcoming.push(entry);
        else if (info) passed.push(entry);
      }
    }

    upcoming.sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));
    passed.sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));

    return { upcoming, tbd, passed };
  }, [visibleItems]);

  // Soonest upcoming milestone across ALL active competitions (for hero ribbon)
  const soonestAgenda = useMemo(() => {
    let best: {
      item: HackathonItem;
      title: string;
      date: string;
      info: NonNullable<ReturnType<typeof getDeadlineInfo>>;
    } | null = null;

    for (const item of items) {
      if (item.status === "completed") continue;
      const candidates: { title: string; date?: string }[] = [
        ...(item.timeline ?? []).map((t) => ({ title: t.title, date: t.date })),
        ...(item.deadline ? [{ title: "Deadline Daftar", date: item.deadline }] : []),
      ];
      for (const c of candidates) {
        if (!c.date) continue;
        const info = getDeadlineInfo(c.date);
        if (!info || info.diffDays < 0) continue;
        if (!best || info.diffDays < best.info.diffDays) {
          best = { item, title: c.title, date: c.date, info };
        }
      }
    }
    return best;
  }, [items]);

  // CRUD Mutations (Optimistic UI + Background Cloud Gist Sync)
  const handleSaveForm = async (payload: HackathonFormPayload) => {
    const now = new Date().toISOString();

    if (editingItem) {
      const updated: HackathonItem = {
        ...editingItem,
        ...payload,
        updatedAt: now,
      };
      const nextList = items.map((i) => (i.id === editingItem.id ? updated : i));
      setItems(nextList);
      persistLocalCache(nextList);
      setSyncState("saving");

      try {
        const res = await fetch(
          `/api/hackathons/${encodeURIComponent(editingItem.id)}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            items?: HackathonItem[];
            updatedAt?: string;
            storageMode?: "gist" | "local";
          };
          if (data.storageMode === "gist" && Array.isArray(data.items)) {
            setItems(data.items);
            persistLocalCache(data.items);
            setStorageMode("gist");
          }
          if (data.updatedAt) setLastSyncedAt(data.updatedAt);
          setSyncState("idle");
        } else {
          setSyncState("error");
        }
      } catch {
        setSyncState("error");
      }
      showToast("Perubahan tersimpan");
    } else {
      const created: HackathonItem = {
        id: makeId("evt"),
        ...payload,
        createdAt: now,
        updatedAt: now,
      };
      const nextList = [created, ...items];
      setItems(nextList);
      persistLocalCache(nextList);
      setSyncState("saving");

      try {
        const res = await fetch("/api/hackathons", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(created),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            items?: HackathonItem[];
            updatedAt?: string;
            storageMode?: "gist" | "local";
          };
          if (data.storageMode === "gist" && Array.isArray(data.items)) {
            setItems(data.items);
            persistLocalCache(data.items);
            setStorageMode("gist");
          }
          if (data.updatedAt) setLastSyncedAt(data.updatedAt);
          setSyncState("idle");
        } else {
          setSyncState("error");
        }
      } catch {
        setSyncState("error");
      }
      showToast(`"${created.name}" ditambahkan`);
    }
  };

  const handleStatusChange = async (id: string, status: HackathonStatus) => {
    const now = new Date().toISOString();
    const nextList = items.map((i) =>
      i.id === id ? { ...i, status, updatedAt: now } : i
    );
    setItems(nextList);
    persistLocalCache(nextList);
    setSyncState("saving");
    showToast(`Status → ${STATUS_MAP[status].label}`);

    try {
      const res = await fetch(`/api/hackathons/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          updatedAt?: string;
          storageMode?: "gist" | "local";
        };
        if (data.updatedAt) setLastSyncedAt(data.updatedAt);
        if (data.storageMode) setStorageMode(data.storageMode);
        setSyncState("idle");
      } else {
        setSyncState("error");
      }
    } catch {
      setSyncState("error");
    }
  };

  const handleTogglePin = async (id: string) => {
    const target = items.find((i) => i.id === id);
    if (!target) return;
    const pinned = !target.pinned;
    const nextList = items.map((i) => (i.id === id ? { ...i, pinned } : i));
    setItems(nextList);
    persistLocalCache(nextList);
    setSyncState("saving");
    showToast(pinned ? "Disematkan ke atas" : "Pin dilepas");

    try {
      const res = await fetch(`/api/hackathons/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pinned }),
      });
      if (res.ok) {
        const data = (await res.json()) as { updatedAt?: string };
        if (data.updatedAt) setLastSyncedAt(data.updatedAt);
        setSyncState("idle");
      } else {
        setSyncState("error");
      }
    } catch {
      setSyncState("error");
    }
  };

  const handleDelete = async (id: string) => {
    const target = items.find((i) => i.id === id);
    const nextList = items.filter((i) => i.id !== id);
    setItems(nextList);
    persistLocalCache(nextList);
    setSyncState("saving");
    showToast(target ? `"${target.name}" dihapus` : "Lomba dihapus");

    try {
      const res = await fetch(`/api/hackathons/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        const data = (await res.json()) as { updatedAt?: string };
        if (data.updatedAt) setLastSyncedAt(data.updatedAt);
        setSyncState("idle");
      } else {
        setSyncState("error");
      }
    } catch {
      setSyncState("error");
    }
  };

  const handleImport = async (importedItems: HackathonItem[]) => {
    setItems(importedItems);
    persistLocalCache(importedItems);
    setSyncState("saving");

    try {
      const res = await fetch("/api/hackathons", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: importedItems }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          items?: HackathonItem[];
          updatedAt?: string;
          storageMode?: "gist" | "local";
        };
        if (data.storageMode === "gist" && Array.isArray(data.items)) {
          setItems(data.items);
          persistLocalCache(data.items);
        }
        if (data.updatedAt) setLastSyncedAt(data.updatedAt);
        setSyncState("idle");
      } else {
        setSyncState("error");
      }
    } catch {
      setSyncState("error");
    }
    showToast("Data berhasil diimpor");
  };

  const handleCopyUrl = async (url: string, label: string) => {
    try {
      await navigator.clipboard.writeText(url);
      showToast(`Link ${label} disalin`);
    } catch {
      showToast("Gagal menyalin link");
    }
  };

  const openCreateModal = () => {
    setEditingItem(null);
    setModalOpen(true);
  };

  const openEditModal = (item: HackathonItem) => {
    setEditingItem(item);
    setModalOpen(true);
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <LiquidBackdrop />

      {/* Sticky 64px Frosted Liquid Navbar */}
      <header className="sticky top-0 z-30 liquid-nav">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          {/* Brand Orb + Title */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="jelly-interactive jelly-btn-primary h-9 w-9 rounded-full flex items-center justify-center shrink-0">
              <Trophy className="w-4 h-4 relative z-10" />
            </div>
            <div className="min-w-0">
              <span className="block text-[15.5px] font-bold tracking-[-0.02em] text-[var(--ink-primary)] leading-tight whitespace-nowrap">
                HackTrack
              </span>
              <span className="hidden sm:block text-[11px] text-[var(--ink-tertiary)] leading-tight whitespace-nowrap">
                Catatan Hackathon & Lomba
              </span>
            </div>
          </div>

          {/* Right Action Controls (Generous breathing room on 390px!) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setBackupOpen(true)}
              title={
                storageMode === "gist"
                  ? "Tersinkron ke Cloud Gist — klik untuk Sync & Backup"
                  : "Mode lokal — klik untuk Sync & Backup"
              }
              aria-label="Sinkronisasi cloud dan backup"
              className="jelly-interactive jelly-btn-glass h-9 w-9 sm:w-auto sm:px-3 rounded-full flex items-center justify-center gap-1.5 text-[12px] font-medium text-[var(--ink-secondary)] cursor-pointer whitespace-nowrap shrink-0"
            >
              {syncState === "syncing" || syncState === "saving" ? (
                <RefreshCw className="w-4 h-4 animate-spin text-[var(--accent)]" />
              ) : storageMode === "gist" && syncState !== "error" ? (
                <Cloud className="w-4 h-4 text-teal-600" />
              ) : (
                <CloudOff className="w-4 h-4 text-amber-600" />
              )}
              <span className="hidden sm:inline">
                {syncState === "saving"
                  ? "Menyimpan..."
                  : syncState === "syncing"
                  ? "Sync..."
                  : storageMode === "gist"
                  ? "Tersinkron"
                  : "Lokal"}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={dark ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
              title={dark ? "Mode terang" : "Mode gelap"}
              className="jelly-interactive jelly-btn-glass h-9 w-9 rounded-full flex items-center justify-center text-[var(--ink-secondary)] cursor-pointer shrink-0"
            >
              {dark ? (
                <Sun className="w-4 h-4 text-amber-300" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={openCreateModal}
              className="jelly-interactive jelly-btn-primary h-9 px-3.5 sm:px-4 rounded-full text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 relative z-10" />
              <span className="relative z-10 sm:hidden">Tambah</span>
              <span className="relative z-10 hidden sm:inline">Tambah Lomba</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Centered Canvas */}
      <main className="flex-1 w-full max-w-[1120px] mx-auto px-4 sm:px-6 pt-5 pb-24 sm:py-7 space-y-5">
        {/* Compact Hero + 3 Clickable Stat Cushions + Nearest Agenda Strip */}
        <section className="liquid-glass p-4 sm:p-6">
          <div className="relative z-10 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h1 className="text-[24px] sm:text-[30px] font-semibold tracking-[-0.025em] leading-[1.18] text-[var(--ink-primary)]">
                  Hackathon & Lomba
                </h1>
                <p className="text-[13.5px] sm:text-[14.5px] text-[var(--ink-secondary)] mt-1">
                  Link pendaftaran, deadline, timeline, dan status ikut dalam satu tempat.
                </p>
              </div>

              {/* View Switcher Pill (Kartu | Timeline) */}
              <div className="liquid-well rounded-full p-1 inline-flex items-center self-start sm:self-auto gap-1">
                <button
                  type="button"
                  onClick={() => setViewMode("cards")}
                  className={`jelly-interactive rounded-full px-3 py-1.5 text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    viewMode === "cards"
                      ? "liquid-tab-bubble text-[var(--ink-primary)] font-semibold"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Kartu</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("timeline")}
                  className={`jelly-interactive rounded-full px-3 py-1.5 text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                    viewMode === "timeline"
                      ? "liquid-tab-bubble text-[var(--ink-primary)] font-semibold"
                      : "text-[var(--ink-secondary)]"
                  }`}
                >
                  <CalendarClock className="w-3.5 h-3.5" />
                  <span>Timeline</span>
                </button>
              </div>
            </div>

            {/* 3 Stat Cushions */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3.5">
              <button
                type="button"
                onClick={() =>
                  setActiveTab((prev) =>
                    prev === "not_registered" ? "all" : "not_registered"
                  )
                }
                className={`liquid-subcard jelly-tile px-2.5 py-3 sm:p-4 text-left cursor-pointer transition-all ${
                  activeTab === "not_registered"
                    ? "ring-2 ring-amber-500/45"
                    : ""
                }`}
              >
                <span className="block text-[11px] sm:text-[13px] font-medium text-[var(--ink-secondary)] whitespace-nowrap">
                  Belum Daftar
                </span>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  <span className="font-mono-num text-[22px] sm:text-[30px] font-bold tracking-tight text-[var(--ink-primary)] leading-none">
                    {stats.notRegistered}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  setActiveTab((prev) =>
                    prev === "need_team" ? "all" : "need_team"
                  )
                }
                className={`liquid-subcard jelly-tile px-2.5 py-3 sm:p-4 text-left cursor-pointer transition-all ${
                  activeTab === "need_team"
                    ? "ring-2 ring-[#635BFF]/45"
                    : ""
                }`}
              >
                <span className="block text-[11px] sm:text-[13px] font-medium text-[var(--ink-secondary)] whitespace-nowrap">
                  Cari Tim
                </span>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#635BFF] shrink-0" />
                  <span className="font-mono-num text-[22px] sm:text-[30px] font-bold tracking-tight text-[var(--ink-primary)] leading-none">
                    {stats.needTeam}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  setActiveTab((prev) =>
                    prev === "registered" ? "all" : "registered"
                  )
                }
                className={`liquid-subcard jelly-tile px-2.5 py-3 sm:p-4 text-left cursor-pointer transition-all ${
                  activeTab === "registered"
                    ? "ring-2 ring-teal-500/45"
                    : ""
                }`}
              >
                <span className="block text-[11px] sm:text-[13px] font-medium text-[var(--ink-secondary)] whitespace-nowrap">
                  Sudah Daftar
                </span>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="w-2 h-2 rounded-full bg-teal-500 shrink-0" />
                  <span className="font-mono-num text-[22px] sm:text-[30px] font-bold tracking-tight text-[var(--ink-primary)] leading-none">
                    {stats.registered}
                  </span>
                </div>
              </button>
            </div>

            {/* Nearest Upcoming Agenda Ribbon */}
            {soonestAgenda && viewMode === "cards" && (
              <button
                type="button"
                onClick={() => setViewMode("timeline")}
                className="liquid-subcard jelly-tile px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold font-mono-num ${toneBadgeClass(
                      soonestAgenda.info.tone
                    )}`}
                  >
                    {soonestAgenda.info.label}
                  </span>
                  <div className="min-w-0 text-[12.5px] sm:text-[13px] truncate">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {soonestAgenda.title}
                    </span>
                    <span className="text-[var(--ink-secondary)]">
                      {" "}
                      · {soonestAgenda.item.name} ({soonestAgenda.info.formattedDate})
                    </span>
                  </div>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--accent)] whitespace-nowrap">
                  <span className="hidden sm:inline">Lihat Timeline</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Filter Tabs + Search Toolbar */}
        <section className="liquid-glass rounded-[22px] p-2.5 sm:p-3">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <nav
              aria-label="Filter status lomba"
              className="liquid-well rounded-full p-1 flex items-center gap-1 overflow-x-auto no-scrollbar"
            >
              {FILTER_TABS.map((tab) => {
                const active = activeTab === tab.id;
                const count =
                  tab.id === "all"
                    ? stats.total
                    : tab.id === "not_registered"
                    ? stats.notRegistered
                    : tab.id === "need_team"
                    ? stats.needTeam
                    : tab.id === "registered"
                    ? stats.registered
                    : stats.completed;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`jelly-interactive rounded-full px-3 sm:px-3.5 py-1.5 text-[12.5px] font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? "liquid-tab-bubble text-[var(--ink-primary)] font-semibold"
                        : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="font-mono-num text-[11px] opacity-65">
                      {count}
                    </span>
                  </button>
                );
              })}
            </nav>

            <div className="relative w-full lg:w-72 shrink-0">
              <Search className="w-4 h-4 text-[var(--ink-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari lomba, jadwal, link..."
                aria-label="Cari lomba"
                className="liquid-input w-full rounded-full pl-9 pr-9 py-2 text-[13px]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Bersihkan pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--ink-tertiary)] hover:text-[var(--ink-primary)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </section>

        {/* VIEW 1: Cards Grid */}
        {viewMode === "cards" ? (
          visibleItems.length > 0 ? (
            <section
              aria-label="Daftar hackathon dan lomba"
              className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5"
            >
              {visibleItems.map((item) => (
                <HackathonCard
                  key={item.id}
                  item={item}
                  onStatusChange={handleStatusChange}
                  onTogglePin={handleTogglePin}
                  onEdit={openEditModal}
                  onDelete={handleDelete}
                  onCopyUrl={handleCopyUrl}
                />
              ))}
            </section>
          ) : (
            <section className="liquid-glass p-8 sm:p-10 text-center">
              <div className="relative z-10 max-w-sm mx-auto space-y-3">
                <div className="mx-auto w-12 h-12 rounded-full jelly-badge-accent flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h2 className="text-[17px] font-semibold text-[var(--ink-primary)]">
                  {query
                    ? "Tidak ada lomba yang cocok"
                    : activeTab === "all"
                    ? "Belum ada catatan lomba"
                    : "Belum ada lomba di status ini"}
                </h2>
                <p className="text-[13.5px] text-[var(--ink-secondary)]">
                  {query
                    ? "Coba kata kunci lain atau bersihkan filter pencarian."
                    : "Tempel link IG atau website pendaftaran buat otomatis deteksi jadwalnya."}
                </p>
                <div className="pt-1 flex items-center justify-center gap-2">
                  {(query || activeTab !== "all") && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setActiveTab("all");
                      }}
                      className="jelly-interactive jelly-btn-glass rounded-full px-4 py-2 text-[13px] font-medium cursor-pointer"
                    >
                      Tampilkan Semua
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="jelly-interactive jelly-btn-primary rounded-full px-5 py-2 text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 relative z-10" />
                    <span className="relative z-10">Tambah Lomba</span>
                  </button>
                </div>
              </div>
            </section>
          )
        ) : (
          /* VIEW 2: Master Chronological Timeline Across All Competitions */
          <section aria-label="Jadwal dan timeline seluruh lomba" className="space-y-5">
            {masterTimeline.upcoming.length > 0 ? (
              <div className="liquid-glass p-5 sm:p-6">
                <div className="relative z-10 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="text-[17px] sm:text-[18px] font-semibold text-[var(--ink-primary)]">
                        Jadwal & Deadline Mendatang
                      </h2>
                      <p className="text-[12.5px] text-[var(--ink-secondary)]">
                        Diurutkan dari tanggal terdekat di semua lomba aktif
                      </p>
                    </div>
                    <span className="jelly-badge-accent rounded-full px-3 py-1 text-[11.5px] font-semibold font-mono-num">
                      {masterTimeline.upcoming.length} agenda
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {masterTimeline.upcoming.map((entry) => {
                      const statusMeta =
                        STATUS_MAP[entry.item.status] ?? STATUS_MAP.not_registered;
                      const primaryLink =
                        entry.item.links.find((l) => l.kind === "register") ??
                        entry.item.links[0];

                      return (
                        <div
                          key={entry.key}
                          className="liquid-subcard p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            {/* Countdown Pill */}
                            <div className="flex flex-col items-center shrink-0 min-w-[66px]">
                              <span
                                className={`w-full text-center rounded-full px-2.5 py-1 text-[12px] font-bold font-mono-num ${toneBadgeClass(
                                  entry.deadlineInfo?.tone
                                )}`}
                              >
                                {entry.deadlineInfo?.label}
                              </span>
                              <span className="text-[11px] font-mono-num text-[var(--ink-tertiary)] mt-1 whitespace-nowrap">
                                {entry.deadlineInfo?.formattedDate}
                              </span>
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h3 className="text-[14.5px] font-semibold text-[var(--ink-primary)] leading-snug">
                                  {entry.stepTitle}
                                </h3>
                                {entry.isRegistrationDeadline && (
                                  <span className="jelly-badge-amber rounded-full px-2 py-0.5 text-[10.5px] font-semibold">
                                    Pendaftaran
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[12.5px] text-[var(--ink-secondary)]">
                                <span className="font-medium text-[var(--ink-primary)]/85">
                                  {entry.item.name}
                                </span>
                                {entry.dateLabel && (
                                  <span className="text-[var(--ink-tertiary)] font-mono-num text-[11.5px]">
                                    · {entry.dateLabel}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pl-[78px] sm:pl-0">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-semibold whitespace-nowrap ${statusMeta.badgeClass}`}
                            >
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`}
                              />
                              <span>{statusMeta.label}</span>
                            </span>

                            {primaryLink && (
                              <a
                                href={primaryLink.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="jelly-interactive jelly-btn-glass rounded-full px-3 py-1 text-[12px] font-medium inline-flex items-center gap-1 text-[var(--ink-primary)] whitespace-nowrap"
                              >
                                <span>Buka</span>
                                <ExternalLink className="w-3 h-3 opacity-60" />
                              </a>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="liquid-glass p-8 text-center">
                <p className="relative z-10 text-[14px] text-[var(--ink-secondary)]">
                  Belum ada jadwal mendatang. Edit lomba untuk menambahkan deadline atau timeline.
                </p>
              </div>
            )}

            {/* TBD / Upcoming Stages without exact date yet */}
            {masterTimeline.tbd.length > 0 && (
              <div className="liquid-glass p-5 sm:p-6">
                <div className="relative z-10 space-y-3">
                  <h3 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                    Tahap Berikutnya (Tanggal Menyusul)
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {masterTimeline.tbd.map((entry) => (
                      <div
                        key={entry.key}
                        className="liquid-subcard px-3.5 py-3 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-[var(--ink-primary)] truncate">
                            {entry.stepTitle}
                          </p>
                          <p className="text-[12px] text-[var(--ink-secondary)] truncate">
                            {entry.item.name}
                          </p>
                        </div>
                        <span className="jelly-badge-neutral rounded-full px-2.5 py-0.5 text-[11px] font-mono-num shrink-0">
                          {entry.dateLabel || "TBD"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Mobile Floating Quick-Add Agar-Agar Pill */}
      <div className="sm:hidden fixed bottom-5 right-4 z-30">
        <button
          type="button"
          onClick={openCreateModal}
          aria-label="Tambah lomba baru"
          className="jelly-interactive jelly-btn-primary h-12 px-5 rounded-full text-[14px] font-semibold flex items-center gap-1.5 cursor-pointer shadow-xl whitespace-nowrap"
        >
          <Plus className="w-5 h-5 relative z-10" />
          <span className="relative z-10">Tambah</span>
        </button>
      </div>

      {/* Toast Feedback Pill */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
        >
          <div className="liquid-glass animate-jelly-pop rounded-full px-4 py-2 text-[13px] font-medium text-[var(--ink-primary)] whitespace-nowrap shadow-lg">
            <span className="relative z-10">{toast}</span>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      <HackathonModal
        open={modalOpen}
        initialItem={editingItem}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveForm}
      />

      {/* Sync & Backup Modal */}
      <BackupModal
        open={backupOpen}
        items={items}
        storageMode={storageMode}
        lastSyncedAt={lastSyncedAt}
        syncing={syncState === "syncing"}
        onRefresh={() => refreshFromCloud(false)}
        onClose={() => setBackupOpen(false)}
        onImport={handleImport}
      />
    </div>
  );
}

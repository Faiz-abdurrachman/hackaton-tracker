"use client";

import { ChangeEvent, useRef, useState } from "react";
import { Cloud, Download, HardDrive, RefreshCw, Upload, X } from "lucide-react";
import { HackathonItem } from "@/types/hackathon";

interface BackupModalProps {
  open: boolean;
  items: HackathonItem[];
  storageMode: "gist" | "local";
  lastSyncedAt: string | null;
  syncing: boolean;
  onRefresh: () => Promise<void>;
  onClose: () => void;
  onImport: (items: HackathonItem[]) => Promise<void>;
}

export function BackupModal({
  open,
  items,
  storageMode,
  lastSyncedAt,
  syncing,
  onRefresh,
  onClose,
  onImport,
}: BackupModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [importing, setImporting] = useState(false);

  if (!open) return null;

  const handleExport = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      items,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `hacktrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg("Backup JSON berhasil diunduh.");
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    setStatusMsg("");
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { items?: HackathonItem[] } | HackathonItem[];
      const list = Array.isArray(parsed) ? parsed : parsed?.items;
      if (!Array.isArray(list)) {
        setStatusMsg("Format JSON tidak dikenali.");
        return;
      }
      await onImport(list);
      setStatusMsg(`Berhasil import ${list.length} catatan lomba.`);
    } catch {
      setStatusMsg("Gagal membaca file JSON.");
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const formattedSync = lastSyncedAt
    ? new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(lastSyncedAt))
    : "Belum tersinkron";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B0F1F]/40 backdrop-blur-[6px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="backup-title"
        onClick={(e) => e.stopPropagation()}
        className="liquid-glass animate-jelly-pop w-full max-w-[420px] p-5 space-y-4"
      >
        <div className="relative z-10 flex items-center justify-between">
          <h2
            id="backup-title"
            className="text-[17px] font-semibold text-[var(--ink-primary)]"
          >
            Sinkronisasi & Backup
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="jelly-interactive jelly-btn-glass h-8 w-8 rounded-full flex items-center justify-center text-[var(--ink-secondary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="relative z-10 liquid-subcard p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[13.5px] font-semibold text-[var(--ink-primary)]">
              {storageMode === "gist" ? (
                <>
                  <Cloud className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>GitHub Private Gist Aktif</span>
                </>
              ) : (
                <>
                  <HardDrive className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Mode Penyimpanan Lokal</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={() => void onRefresh()}
              disabled={syncing}
              className="jelly-interactive jelly-btn-glass rounded-full px-2.5 py-1 text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-55 shrink-0"
            >
              <RefreshCw className={`w-3 h-3 ${syncing ? "animate-spin" : ""}`} />
              <span>Sync</span>
            </button>
          </div>
          <p className="text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">
            {storageMode === "gist"
              ? "Semua perubahan otomatis tersimpan ke Private Gist sehingga HP dan Desktop selalu sama."
              : "Data tersimpan di browser ini. Tambahkan GITHUB_TOKEN & GIST_ID di Vercel untuk sync cloud."}
          </p>
          <p className="text-[11.5px] text-[var(--ink-tertiary)] font-mono-num">
            Total: {items.length} lomba · Update: {formattedSync}
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="jelly-interactive jelly-btn-glass rounded-2xl py-2.5 px-3 text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            disabled={importing}
            onClick={() => fileRef.current?.click()}
            className="jelly-interactive jelly-btn-glass rounded-2xl py-2.5 px-3 text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Upload className="w-4 h-4" />
            <span>{importing ? "Mengimpor..." : "Import JSON"}</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {statusMsg && (
          <p className="relative z-10 text-[12.5px] text-center text-[var(--ink-secondary)]">
            {statusMsg}
          </p>
        )}
      </div>
    </div>
  );
}

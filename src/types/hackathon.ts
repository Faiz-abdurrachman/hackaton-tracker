export type HackathonStatus =
  | "not_registered"
  | "need_team"
  | "registered"
  | "completed";

export type LinkKind =
  | "register"
  | "instagram"
  | "whatsapp"
  | "dashboard"
  | "discord"
  | "guidebook"
  | "website";

export interface HackathonLink {
  id: string;
  label: string;
  url: string;
  kind: LinkKind;
}

export interface HackathonItem {
  id: string;
  name: string;
  organizer?: string;
  category: string;
  status: HackathonStatus;
  deadline?: string; // YYYY-MM-DD
  eventDate?: string; // YYYY-MM-DD
  links: HackathonLink[];
  notes?: string;
  pinned?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface HackathonStore {
  version: 1;
  updatedAt: string;
  items: HackathonItem[];
}

export interface StatusMeta {
  value: HackathonStatus;
  label: string;
  shortLabel: string;
  description: string;
  badgeClass: string;
  dotClass: string;
}

export const STATUS_OPTIONS: StatusMeta[] = [
  {
    value: "not_registered",
    label: "Belum Daftar",
    shortLabel: "Belum Daftar",
    description: "Baru disimpan, belum registrasi",
    badgeClass: "jelly-badge-amber",
    dotClass: "bg-amber-500",
  },
  {
    value: "need_team",
    label: "Cari Tim",
    shortLabel: "Cari Tim",
    description: "Sudah daftar tapi belum lengkap tim",
    badgeClass: "jelly-badge-accent",
    dotClass: "bg-[#635BFF]",
  },
  {
    value: "registered",
    label: "Sudah Daftar",
    shortLabel: "Sudah Daftar",
    description: "Registrasi beres, siap gas",
    badgeClass: "jelly-badge-mint",
    dotClass: "bg-teal-500",
  },
  {
    value: "completed",
    label: "Selesai",
    shortLabel: "Selesai",
    description: "Sudah submit atau selesai ikut",
    badgeClass: "jelly-badge-neutral",
    dotClass: "bg-slate-400",
  },
];

export const STATUS_MAP: Record<HackathonStatus, StatusMeta> = Object.fromEntries(
  STATUS_OPTIONS.map((s) => [s.value, s])
) as Record<HackathonStatus, StatusMeta>;

export const CATEGORY_PRESETS = [
  "Hackathon",
  "Lomba",
  "AI",
  "Web3",
  "CTF",
  "UI/UX",
  "Bisnis",
  "Lainnya",
] as const;

export const LINK_KIND_LABELS: Record<LinkKind, string> = {
  register: "Pendaftaran",
  instagram: "Instagram",
  whatsapp: "WA Grup",
  dashboard: "Dashboard",
  discord: "Discord",
  guidebook: "Guidebook",
  website: "Website",
};

export const FALLBACK_SEED_ITEMS: HackathonItem[] = [
  {
    id: "hacktiv8-ibm",
    name: "Hacktiv8 x IBM Hackathon",
    organizer: "Hacktiv8 & IBM",
    category: "Hackathon",
    status: "registered",
    links: [
      {
        id: "l-h1",
        label: "Pendaftaran",
        url: "https://my.hacktiv8.com/hackathonibm2",
        kind: "register",
      },
      {
        id: "l-h2",
        label: "Instagram",
        url: "https://www.instagram.com/p/DgeVBsjI12y/?utm_source=ig_web_copy_link&evlk=NTc4MTIwNjQ2YQ==",
        kind: "instagram",
      },
      {
        id: "l-h3",
        label: "WA Grup",
        url: "https://chat.whatsapp.com/Ip0Y9QN39S9EVPyUKHb3Z8",
        kind: "whatsapp",
      },
    ],
    notes: "Sudah daftar & masuk grup WA.",
    pinned: true,
    createdAt: "2026-12-13T17:00:00.000Z",
    updatedAt: "2026-12-13T17:00:00.000Z",
  },
  {
    id: "upnv-jatim",
    name: "Hackathon UPNV Jatim",
    organizer: "UPN Veteran Jawa Timur",
    category: "Hackathon",
    status: "need_team",
    links: [
      {
        id: "l-u1",
        label: "Pendaftaran",
        url: "https://hackathonupnvjt.id/daftar",
        kind: "register",
      },
      {
        id: "l-u2",
        label: "Dashboard",
        url: "https://app.hackathonupnvjt.id/",
        kind: "dashboard",
      },
      {
        id: "l-u3",
        label: "Instagram",
        url: "https://www.instagram.com/p/DgZfJNUx5nG/?utm_source=ig_web_copy_link&avpt=NTc4MTIwNjQ2YQ==",
        kind: "instagram",
      },
    ],
    notes: "Sudah daftar tapi belum ada tim — perlu cari anggota tim.",
    pinned: true,
    createdAt: "2026-12-13T17:01:00.000Z",
    updatedAt: "2026-12-13T17:01:00.000Z",
  },
  {
    id: "gdg-event",
    name: "GDG Hackathon / Event",
    organizer: "Google Developer Groups",
    category: "Hackathon",
    status: "not_registered",
    links: [
      {
        id: "l-g1",
        label: "Instagram",
        url: "https://www.instagram.com/p/DgJ8bOPkYR6/?utm_source=ig_web_copy_link&gwpx=NTc4MTIwNjQ2YQ==",
        kind: "instagram",
      },
    ],
    notes: "Baru simpan postingan IG, cek detail pendaftaran.",
    pinned: false,
    createdAt: "2026-12-13T17:02:00.000Z",
    updatedAt: "2026-12-13T17:02:00.000Z",
  },
];

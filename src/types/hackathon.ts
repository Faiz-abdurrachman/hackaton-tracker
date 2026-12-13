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

export interface TimelineStep {
  id: string;
  title: string;
  date?: string; // YYYY-MM-DD (used for sorting & H-X countdown)
  dateLabel?: string; // e.g. "23 Nov – 25 Des 2026" or "Segera diumumkan"
  done?: boolean;
}

export interface HackathonItem {
  id: string;
  name: string;
  organizer?: string;
  category: string;
  status: HackathonStatus;
  deadline?: string; // YYYY-MM-DD (primary registration deadline)
  eventDate?: string; // YYYY-MM-DD
  timeline?: TimelineStep[];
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
    id: "upnv-jatim",
    name: "Sustainable Industry Hack 2026",
    organizer: "STP UPN Veteran Jawa Timur",
    category: "Hackathon",
    status: "need_team",
    deadline: "2026-12-25",
    timeline: [
      {
        id: "tl-u1",
        title: "Sosialisasi Daring (16.00–17.25 WIB)",
        date: "2026-12-17",
        dateLabel: "17 Des 2026",
      },
      {
        id: "tl-u2",
        title: "Batas Pendaftaran & Proposal PDF",
        date: "2026-12-25",
        dateLabel: "23 Nov – 25 Des 2026",
      },
      {
        id: "tl-u3",
        title: "Seleksi Pra-Hackathon (Top 10 Tim)",
        dateLabel: "Segera diumumkan",
      },
      {
        id: "tl-u4",
        title: "4 Hari Hackathon & Pitching Demo Day",
        dateLabel: "Segera diumumkan",
      },
      {
        id: "tl-u5",
        title: "Akselerasi 90 Hari",
        dateLabel: "Pasca-acara",
      },
    ],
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
        id: "l-u4",
        label: "Timeline Web",
        url: "https://hackathonupnvjt.id/timeline",
        kind: "guidebook",
      },
      {
        id: "l-u3",
        label: "Instagram",
        url: "https://www.instagram.com/p/DgZfJNUx5nG/?utm_source=ig_web_copy_link&avpt=NTc4MTIwNjQ2YQ==",
        kind: "instagram",
      },
    ],
    notes:
      "Sudah daftar tapi belum ada tim (butuh 3–6 orang, lintas institusi). Gratis · Total hadiah Rp 300 Juta+.",
    pinned: true,
    createdAt: "2026-12-13T17:01:00.000Z",
    updatedAt: "2026-12-13T18:40:00.000Z",
  },
  {
    id: "gdg-event",
    name: "Tech League 2026/2027 — GDGoC IPB",
    organizer: "GDGoC IPB University",
    category: "Hackathon",
    status: "not_registered",
    deadline: "2027-01-04",
    timeline: [
      {
        id: "tl-g1",
        title: "Registrasi Tim (Gel. Reguler · Rp79rb)",
        date: "2027-01-04",
        dateLabel: "7 Des 2026 – 4 Jan 2027",
      },
      {
        id: "tl-g2",
        title: "Pengumpulan Karya",
        date: "2027-01-06",
        dateLabel: "6 Jan 2027",
      },
      {
        id: "tl-g3",
        title: "Seleksi Karya",
        date: "2027-01-10",
        dateLabel: "7–10 Jan 2027",
      },
      {
        id: "tl-g4",
        title: "Final (Daring via Zoom)",
        date: "2027-01-17",
        dateLabel: "17 Jan 2027",
      },
      {
        id: "tl-g5",
        title: "Awarding & Talk Show (Luring)",
        date: "2027-01-30",
        dateLabel: "30 Jan 2027",
      },
    ],
    links: [
      {
        id: "l-g2",
        label: "Pendaftaran",
        url: "https://league.gdgocipb.com/",
        kind: "register",
      },
      {
        id: "l-g3",
        label: "Website GDGoC",
        url: "https://gdgocipb.com/",
        kind: "website",
      },
      {
        id: "l-g1",
        label: "Instagram",
        url: "https://www.instagram.com/p/DgJ8bOPkYR6/?utm_source=ig_web_copy_link&gwpx=NTc4MTIwNjQ2YQ==",
        kind: "instagram",
      },
    ],
    notes:
      "Tema Agentic Era: Software Dev, UI/UX, Business Plan. Tim 2–4 orang · Reguler Rp79.000/tim s/d 4 Jan 2027 23.59 WIB.",
    pinned: false,
    createdAt: "2026-12-13T17:02:00.000Z",
    updatedAt: "2026-12-13T18:40:00.000Z",
  },
  {
    id: "hacktiv8-ibm",
    name: "IBM SkillsBuild National Hackathon",
    organizer: "Hacktiv8, IBM & Komdigi",
    category: "AI",
    status: "registered",
    deadline: "2027-01-31",
    timeline: [
      {
        id: "tl-h1",
        title: "Kelas Persiapan 1",
        date: "2026-12-19",
        dateLabel: "19–20 Des 2026",
      },
      {
        id: "tl-h2",
        title: "Kelas Persiapan 2",
        date: "2027-01-16",
        dateLabel: "16–17 Jan 2027",
      },
      {
        id: "tl-h3",
        title: "Batas Pendaftaran & Kelas 3",
        date: "2027-01-31",
        dateLabel: "30–31 Jan 2027",
      },
      {
        id: "tl-h4",
        title: "Project Submission Stage 1",
        date: "2027-02-14",
        dateLabel: "20 Des 2026 – 14 Feb 2027",
      },
      {
        id: "tl-h5",
        title: "Pengumuman Top 25 Semifinal",
        date: "2027-02-28",
        dateLabel: "28 Feb 2027",
      },
      {
        id: "tl-h6",
        title: "Semifinal Mentoring",
        date: "2027-03-28",
        dateLabel: "27–28 Mar 2027",
      },
      {
        id: "tl-h7",
        title: "Project Submission Stage 2",
        date: "2027-04-10",
        dateLabel: "1 Mar – 10 Apr 2027",
      },
      {
        id: "tl-h8",
        title: "Pengumuman Top 7 Final",
        date: "2027-04-19",
        dateLabel: "19 Apr 2027",
      },
      {
        id: "tl-h9",
        title: "Online Final & Winner Awarding",
        date: "2027-04-24",
        dateLabel: "24 Apr 2027",
      },
    ],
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
    notes:
      "Sudah daftar & masuk grup WA. Gratis · Solo atau maks 2 orang · Grand Prize total Rp 40 Juta + visit IBM/Komdigi.",
    pinned: true,
    createdAt: "2026-12-13T17:00:00.000Z",
    updatedAt: "2026-12-13T18:40:00.000Z",
  },
];

import {
  FALLBACK_SEED_ITEMS,
  HackathonItem,
  HackathonStore,
} from "@/types/hackathon";

const GIST_FILENAME = "hackathons.json";

export interface StoreReadResult {
  store: HackathonStore;
  storageMode: "gist" | "local";
  warning?: string;
}

function getGistConfig() {
  const token = process.env.GITHUB_TOKEN?.trim();
  const gistId = process.env.GIST_ID?.trim();
  return {
    token,
    gistId,
    enabled: Boolean(token && gistId),
  };
}

function defaultStore(): HackathonStore {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    items: FALLBACK_SEED_ITEMS,
  };
}

function sanitizeStore(raw: unknown): HackathonStore {
  if (!raw || typeof raw !== "object") return defaultStore();
  const obj = raw as Partial<HackathonStore>;
  const items = Array.isArray(obj.items)
    ? obj.items.filter(
        (item): item is HackathonItem =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof item.id === "string" &&
          typeof item.name === "string"
      )
    : FALLBACK_SEED_ITEMS;

  return {
    version: 1,
    updatedAt:
      typeof obj.updatedAt === "string" ? obj.updatedAt : new Date().toISOString(),
    items,
  };
}

export async function readHackathonStore(): Promise<StoreReadResult> {
  const { token, gistId, enabled } = getGistConfig();
  if (!enabled || !token || !gistId) {
    return {
      store: defaultStore(),
      storageMode: "local",
      warning: "Cloud Gist belum dikonfigurasi, berjalan dalam mode lokal.",
    };
  }

  try {
    const res = await fetch(`https://api.github.com/gists/${gistId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return {
        store: defaultStore(),
        storageMode: "local",
        warning: `Gagal membaca GitHub Gist (${res.status})`,
      };
    }

    const gist = (await res.json()) as {
      files?: Record<string, { content?: string; truncated?: boolean; raw_url?: string }>;
    };
    const file = gist.files?.[GIST_FILENAME];
    if (!file) {
      return {
        store: defaultStore(),
        storageMode: "gist",
      };
    }

    let content = file.content ?? "";
    if (file.truncated && file.raw_url) {
      const rawRes = await fetch(file.raw_url, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });
      if (rawRes.ok) {
        content = await rawRes.text();
      }
    }

    const parsed = JSON.parse(content) as unknown;
    return {
      store: sanitizeStore(parsed),
      storageMode: "gist",
    };
  } catch (err) {
    console.error("Failed reading GitHub Gist:", err);
    return {
      store: defaultStore(),
      storageMode: "local",
      warning: "Koneksi ke GitHub Gist terganggu, menggunakan fallback lokal.",
    };
  }
}

export async function writeHackathonStore(
  items: HackathonItem[]
): Promise<StoreReadResult> {
  const nextStore: HackathonStore = {
    version: 1,
    updatedAt: new Date().toISOString(),
    items,
  };

  const { token, gistId, enabled } = getGistConfig();
  if (!enabled || !token || !gistId) {
    return {
      store: nextStore,
      storageMode: "local",
      warning: "Cloud Gist belum dikonfigurasi, tersimpan di browser.",
    };
  }

  const res = await fetch(`https://api.github.com/gists/${gistId}`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify({
      files: {
        [GIST_FILENAME]: {
          content: JSON.stringify(nextStore, null, 2),
        },
      },
    }),
    cache: "no-store",
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`GitHub Gist write error (${res.status}): ${body.slice(0, 180)}`);
  }

  return {
    store: nextStore,
    storageMode: "gist",
  };
}

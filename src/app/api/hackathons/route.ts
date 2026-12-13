import { NextResponse } from "next/server";
import { readHackathonStore, writeHackathonStore } from "@/lib/gist-store";
import { buildNewItem } from "@/lib/validate";
import { HackathonItem } from "@/types/hackathon";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

export async function GET() {
  const result = await readHackathonStore();
  return NextResponse.json(
    {
      items: result.store.items,
      updatedAt: result.store.updatedAt,
      storageMode: result.storageMode,
      warning: result.warning,
    },
    { headers: NO_STORE_HEADERS }
  );
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as unknown;
    const item = buildNewItem(body);
    if (!item) {
      return NextResponse.json(
        { error: "Nama lomba wajib diisi." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const current = await readHackathonStore();
    const filtered = current.store.items.filter((i) => i.id !== item.id);
    const nextItems = [item, ...filtered];
    const saved = await writeHackathonStore(nextItems);

    return NextResponse.json(
      {
        item,
        items: saved.store.items,
        updatedAt: saved.store.updatedAt,
        storageMode: saved.storageMode,
        warning: saved.warning,
      },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("POST /api/hackathons failed:", err);
    return NextResponse.json(
      { error: "Gagal menyimpan lomba ke cloud." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as { items?: unknown[] };
    if (!Array.isArray(body?.items)) {
      return NextResponse.json(
        { error: "Format data tidak valid." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }

    const sanitized: HackathonItem[] = [];
    const seenIds = new Set<string>();
    for (const raw of body.items) {
      const item = buildNewItem(raw);
      if (item && !seenIds.has(item.id)) {
        seenIds.add(item.id);
        sanitized.push(item);
      }
      if (sanitized.length >= 250) break;
    }

    const saved = await writeHackathonStore(sanitized);
    return NextResponse.json(
      {
        items: saved.store.items,
        updatedAt: saved.store.updatedAt,
        storageMode: saved.storageMode,
        warning: saved.warning,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("PUT /api/hackathons failed:", err);
    return NextResponse.json(
      { error: "Gagal memperbarui data cloud." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

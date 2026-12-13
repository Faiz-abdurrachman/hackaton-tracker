import { NextResponse } from "next/server";
import { readHackathonStore, writeHackathonStore } from "@/lib/gist-store";
import { mergePatchItem } from "@/lib/validate";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as unknown;

    const current = await readHackathonStore();
    const index = current.store.items.findIndex((i) => i.id === id);
    if (index === -1) {
      return NextResponse.json(
        { error: "Data lomba tidak ditemukan." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const updated = mergePatchItem(current.store.items[index], body);
    const nextItems = [...current.store.items];
    nextItems[index] = updated;

    const saved = await writeHackathonStore(nextItems);
    return NextResponse.json(
      {
        item: updated,
        items: saved.store.items,
        updatedAt: saved.store.updatedAt,
        storageMode: saved.storageMode,
        warning: saved.warning,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("PATCH /api/hackathons/[id] failed:", err);
    return NextResponse.json(
      { error: "Gagal mengupdate data lomba." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const current = await readHackathonStore();
    const nextItems = current.store.items.filter((i) => i.id !== id);

    if (nextItems.length === current.store.items.length) {
      return NextResponse.json(
        { error: "Data lomba tidak ditemukan." },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }

    const saved = await writeHackathonStore(nextItems);
    return NextResponse.json(
      {
        deletedId: id,
        items: saved.store.items,
        updatedAt: saved.store.updatedAt,
        storageMode: saved.storageMode,
        warning: saved.warning,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    console.error("DELETE /api/hackathons/[id] failed:", err);
    return NextResponse.json(
      { error: "Gagal menghapus lomba." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

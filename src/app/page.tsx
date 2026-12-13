import { TrackerApp } from "@/components/TrackerApp";
import { readHackathonStore } from "@/lib/gist-store";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { store, storageMode } = await readHackathonStore();

  return (
    <TrackerApp
      initialItems={store.items}
      initialStorageMode={storageMode}
      initialUpdatedAt={store.updatedAt}
    />
  );
}

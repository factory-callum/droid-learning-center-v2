import type { Metadata } from "next";
import { getAllTracks } from "@/lib/content-service";
import { TracksGrid } from "@/components/TracksGrid";

/** Use dynamic rendering since content is served from the database. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tracks — Droid Learning Center",
  description:
    "Browse all learning tracks. From getting started to enterprise-scale orchestration, find the right path for your skill level.",
};

export default function TracksPage() {
  const tracks = getAllTracks();

  return (
    <div className="flex-1 bg-dark-base-primary px-4 py-12">
      <div className="mx-auto max-w-[1200px]">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl font-bold tracking-tight text-light-base-primary sm:text-4xl">
            Learning Tracks
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-neutral-400">
            Five progressive tracks covering everything from your first Droid
            session to orchestrating multi-agent missions. Tracks 1–2 are free;
            Tracks 3–5 require a login.
          </p>
        </div>

        {/* Track grid */}
        <TracksGrid tracks={tracks} />
      </div>
    </div>
  );
}

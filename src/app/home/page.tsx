"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** The old games page lived at /home. Send visitors (and old bookmarks) to /games. */
export default function OldGamesAddress() {
  const router = useRouter();
  useEffect(() => { router.replace("/games/"); }, [router]);
  return <p className="py-16 text-center text-lg">The games have moved. <Link className="link" href="/games/">Go to Games</Link></p>;
}

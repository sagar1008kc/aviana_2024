"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Old address: settings now live at /settings/. */
export default function OldSettingsAddress() {
  const router = useRouter();
  useEffect(() => { router.replace(`/settings/${window.location.hash}`); }, [router]);
  return <p className="py-16 text-center text-lg">Settings have moved. <Link className="link" href="/settings/">Open Settings</Link></p>;
}

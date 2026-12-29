import { Suspense } from "react";
import type { Metadata } from "next";
import { WatchHome } from "./WatchHome";
import { Loading } from "@/components/ui";

export const metadata: Metadata = {
  title: "Watch & Learn",
  description: "Short animated cartoons for kids about life skills: washing hands, calming down, crossing the road, saving money, saying sorry and brushing teeth. With a quick check after each one.",
};

export default function Page() {
  return <Suspense fallback={<Loading />}><WatchHome /></Suspense>;
}

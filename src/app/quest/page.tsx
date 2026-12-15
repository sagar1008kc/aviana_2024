import { Suspense } from "react";
import type { Metadata } from "next";
import { QuestHome } from "./QuestHome";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Quizzy Quest" };

export default function Page() {
  return <Suspense fallback={<Loading />}><QuestHome /></Suspense>;
}

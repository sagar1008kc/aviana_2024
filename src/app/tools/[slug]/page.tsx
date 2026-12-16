import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TOOLS, getTool } from "@/content/tools";
import { ToolPlayer } from "@/components/tools/ToolPlayer";

export const dynamicParams = false;
export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const tool = getTool((await params).slug);
  return { title: tool ? `${tool.title} · Tools` : "Tools", description: tool?.blurb };
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getTool(slug)) notFound();
  return <ToolPlayer slug={slug} />;
}

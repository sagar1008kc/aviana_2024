import Link from "next/link";
import { Quizzy } from "@/components/Brand";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center gap-4 py-12 text-center">
      <Quizzy mood="think" size={120} />
      <h1 className="text-4xl font-bold">Oops! This page is hiding.</h1>
      <p className="max-w-md text-lg text-ink-soft">We couldn&apos;t find that page. Try one of these instead:</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link href="/" className="btn btn-primary">Home</Link>
        <Link href="/games/" className="btn btn-ghost">Games</Link>
        <Link href="/books/" className="btn btn-ghost">Books</Link>
      </div>
    </div>
  );
}

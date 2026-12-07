import Link from "next/link";
import { ArrowLeft, Scale } from "lucide-react";
import PoliticsCourtsNewsFeed from "@/components/news/PoliticsCourtsNewsFeed";

export default function NewsFeedPage() {
  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black text-zinc-900 dark:text-white">
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800 h-16 px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-100 dark:bg-zinc-900 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-xs font-bold transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500 text-black flex items-center justify-center">
              <Scale className="w-4 h-4" />
            </div>
            <span className="font-black text-sm tracking-tight">Wakheel Legal &amp; Policy Feed</span>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 sm:p-6">
        <PoliticsCourtsNewsFeed />
      </main>
    </div>
  );
}

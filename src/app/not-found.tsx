import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl border border-[#2d3550] bg-[#11131c] text-[#a594ff]">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="font-display text-3xl font-bold text-[#f1f3f9]">
        Page Not Found
      </h1>
      <p className="mt-2 text-sm text-[#adb6cf]">
        The thread, schematic, wiki article, or member profile you requested does not
        exist in this sample dataset.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[#6552e8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#7563f2]"
        >
          Back to Home
        </Link>
        <Link
          href="/forum"
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#55628c] bg-[#171a26] px-5 py-2.5 text-sm font-semibold text-[#f1f3f9] hover:bg-[#1f2435]"
        >
          Browse Forum
        </Link>
      </div>
    </div>
  );
}

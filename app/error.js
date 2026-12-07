"use client";

import { useEffect } from "react";
import Link from "next/link";
import { TrendingDown, RotateCcw, ArrowLeft } from "lucide-react";

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-6 py-16 text-center">
      <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-medium text-emerald-400">
        <TrendingDown className="h-3.5 w-3.5" />
        Unexpected dip
      </span>
      <h2 className="text-2xl font-bold text-white sm:text-4xl">
        Well, that wasn&apos;t in the <span className="text-emerald-400">forecast.</span>
      </h2>
      <p className="mt-4 max-w-md text-gray-400">
        Something crashed harder than a bad investment. No money was lost, just a little dignity.
      </p>
      <div className="mt-10 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <button
          onClick={() => reset()}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-emerald-500"
        >
          <RotateCcw className="h-4 w-4" />
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-emerald-500/30 bg-white/5 px-6 py-3 font-semibold text-white transition-colors hover:bg-white/10"
        >
          <ArrowLeft className="h-4 w-4" />
          Take me home
        </Link>
      </div>
    </div>
  );
}

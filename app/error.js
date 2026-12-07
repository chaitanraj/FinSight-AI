"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function Error({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <h2 className="mb-2 text-2xl font-bold text-white sm:text-3xl">Something went wrong</h2>
      <p className="mb-8 max-w-md text-gray-400">
        An unexpected error occurred. Please try again.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <button
          onClick={() => reset()}
          className="cursor-pointer rounded-full bg-emerald-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-emerald-500"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-full border border-emerald-500/30 bg-white/10 px-6 py-3 font-semibold text-white transition-colors hover:bg-white/20"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}

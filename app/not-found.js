import Link from "next/link";
import { Compass, ArrowLeft, MessageCircle } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center px-6 py-16 text-center">
      <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-medium text-emerald-400">
        <Compass className="h-3.5 w-3.5" />
        Error 404
      </span>

      <h1 className="bg-gradient-to-b from-white to-emerald-500/40 bg-clip-text text-[7rem] font-extrabold leading-none tracking-tighter text-transparent sm:text-[10rem]">
        404
      </h1>

      <h2 className="mt-4 text-2xl font-bold text-white sm:text-4xl">
        Are you lost<span className="text-emerald-400">...?</span>
      </h2>

      <p className="mt-4 max-w-md text-gray-400">
        This page went off-budget and never came back. Even our AI couldn&apos;t forecast this one.
      </p>
      <p className="mt-2 text-sm text-gray-500">
        Don&apos;t worry, your finances are still on track. This URL just isn&apos;t.
      </p>

      <div className="mt-10 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 py-3 font-semibold text-white transition-colors hover:bg-emerald-500"
        >
          <ArrowLeft className="h-4 w-4" />
          Take me home
        </Link>
        <Link
          href="/Chat"
          className="inline-flex items-center justify-center gap-2 rounded-full border border-emerald-500/30 bg-white/5 px-6 py-3 font-semibold text-white transition-colors hover:bg-white/10"
        >
          <MessageCircle className="h-4 w-4" />
          Ask Fin-AI for directions
        </Link>
      </div>
    </div>
  );
}

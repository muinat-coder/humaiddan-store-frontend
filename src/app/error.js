"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function RouteError({ error, reset }) {
  useEffect(() => {
    console.error("[RouteError]", error);
  }, [error]);

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-[#FAF9F7] px-5 py-20">
      <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm sm:p-10">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-secondary-50 text-secondary-600 ring-1 ring-inset ring-secondary-200">
          <AlertTriangle className="size-7" aria-hidden="true" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-bold tracking-[-0.02em] text-primary-950">
          Something unexpected happened
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-gray-600">
          We hit a temporary issue loading this page. Please try again or head back to the store.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => reset?.()}
            className="press-scale inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-primary-500 px-6 text-xs font-bold uppercase tracking-[0.1em] text-white transition-colors hover:bg-primary-700"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            <span>Try again</span>
          </button>
          <Link
            href="/home"
            className="press-scale inline-flex min-h-11 items-center gap-2 rounded-xl border border-gray-300 bg-white px-6 text-xs font-bold uppercase tracking-[0.1em] text-primary-950 transition-colors hover:border-primary-500"
          >
            <Home className="size-4" aria-hidden="true" />
            <span>Return home</span>
          </Link>
        </div>
      </div>
    </main>
  );
}

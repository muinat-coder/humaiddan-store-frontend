"use client";

export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#FAF9F7] px-5 py-20 font-sans text-gray-900">
        <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-[#0C1542]">
            Humaiddan Stores hit a snag
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-gray-600">
            Please reload the page to continue browsing.
          </p>
          <button
            type="button"
            onClick={() => reset?.()}
            className="mt-6 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl bg-[#0C1542] px-6 text-xs font-bold uppercase tracking-[0.1em] text-white"
          >
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}

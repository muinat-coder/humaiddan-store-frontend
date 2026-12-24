import path from "node:path";
import { fileURLToPath } from "node:url";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {(phase: string) => import('next').NextConfig} */
export default function createNextConfig(phase) {
  return {
    outputFileTracingRoot: __dirname,
    // Keep dev and production build artifacts separate so `next build`
    // never deletes manifests out from under a running `next dev` server.
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    images: {
      unoptimized: true,
    },
  };
}

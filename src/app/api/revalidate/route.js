import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

function secretsMatch(provided, expected) {
  if (typeof provided !== "string" || typeof expected !== "string") return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/**
 * On-demand ISR endpoint invoked by the Heroku backend when an admin
 * creates, updates, or deletes a product, category, collection, or review.
 *
 * Protected by REVALIDATE_SECRET (header: x-revalidate-secret).
 */
export async function POST(request) {
  const secret = process.env.REVALIDATE_SECRET;
  const provided = request.headers.get("x-revalidate-secret");

  if (!secret) {
    return NextResponse.json(
      { ok: false, error: "REVALIDATE_SECRET is not configured." },
      { status: 503 }
    );
  }

  if (!secretsMatch(provided, secret)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized." },
      { status: 401 }
    );
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const tags = Array.isArray(body.tags)
    ? body.tags
        .map((t) => String(t ?? "").trim())
        .filter((t) => t.length > 0 && t.length <= 80 && /^[a-zA-Z0-9:_-]+$/.test(t))
        .slice(0, 50)
    : [];
  const paths = Array.isArray(body.paths)
    ? body.paths
        .map((p) => String(p ?? "").trim())
        .filter((p) => p.startsWith("/") && !p.startsWith("//") && p.length <= 200)
        .slice(0, 50)
    : [];

  for (const tag of tags) {
    revalidateTag(tag);
  }
  for (const path of paths) {
    revalidatePath(path === "/home" ? "/" : path);
  }

  // Fallback: refresh storefront home & shop if caller sent no specifics.
  if (tags.length === 0 && paths.length === 0) {
    revalidateTag("catalog");
    revalidatePath("/");
    revalidatePath("/shop");
  }

  return NextResponse.json({
    ok: true,
    revalidated: { tags, paths },
    at: new Date().toISOString(),
  });
}

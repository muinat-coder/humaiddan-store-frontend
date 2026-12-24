import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";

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

  if (!provided || provided !== secret) {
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

  const tags = Array.isArray(body.tags) ? body.tags.filter(Boolean) : [];
  const paths = Array.isArray(body.paths) ? body.paths.filter(Boolean) : [];

  for (const tag of tags) {
    revalidateTag(String(tag));
  }
  for (const path of paths) {
    revalidatePath(String(path));
  }

  // Fallback: refresh storefront home & shop if caller sent no specifics.
  if (tags.length === 0 && paths.length === 0) {
    revalidateTag("catalog");
    revalidatePath("/home");
    revalidatePath("/shop");
  }

  return NextResponse.json({
    ok: true,
    revalidated: { tags, paths },
    at: new Date().toISOString(),
  });
}

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[70dvh] flex-col items-center justify-center px-6 py-20 text-center">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent-800">
        404 · Page Not Found
      </p>
      <h1 className="display-heading mt-3 text-4xl text-primary-500 sm:text-5xl">
        PAGE NOT <span className="display-italic text-secondary-500">FOUND.</span>
      </h1>
      <p className="mt-4 max-w-md text-sm text-gray-600">
        The page you requested does not exist or may have moved.
      </p>
      <div className="mt-8 flex gap-3">
        <Button asChild><Link href="/">Storefront Home</Link></Button>
        <Button asChild variant="outline"><Link href="/shop">Browse Shop</Link></Button>
      </div>
    </div>
  );
}

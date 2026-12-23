import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata = { title: "About Us | Humaiddan Stores" };

export default function AboutPage() {
  return (
    <div className="site-container py-12 md:py-20">
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <h1 className="display-heading text-[clamp(2.4rem,4.6vw,4.2rem)] text-primary-500">
            QUALITY &amp;{" "}
            <span className="display-italic text-accent-800">
              AFFORDABILITY.
            </span>
          </h1>
          <p className="mt-6 text-base leading-[1.8] text-gray-600">
            Humaiddan Stores was built around one straightforward promise: good
            clothing should look crisp, hold up to daily life, and remain priced
            fairly for both individual shoppers and Nigerian fashion businesses.
          </p>
          <p className="mt-4 text-base leading-[1.8] text-gray-600">
            Today we supply kids&apos; wear, women&apos;s wear, men&apos;s wear,
            shoes, bags, and accessories across retail and wholesale channels
            nationwide.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild><Link href="/shop">Shop Now</Link></Button>
            <Button asChild variant="outline"><Link href="/wholesale">Wholesale Info</Link></Button>
          </div>
        </div>
        <div className="relative aspect-[4/5] overflow-hidden bg-gray-200">
          <Image src="/images/split-editorial.jpg" alt="Tailored navy blazer and crimson handbag" fill className="object-cover" />
        </div>
      </div>
    </div>
  );
}

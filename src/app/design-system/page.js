import { notFound } from "next/navigation";
import { DesignSystemView } from "@/components/shared/DesignSystemView";

export const metadata = {
  title: "Design System v1.0 | Humaiddan Stores",
  description:
    "Official brand guide, colour tokens, typography scale, and interface components for Humaiddan Stores.",
  robots: { index: false, follow: false },
};

export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return <DesignSystemView />;
}

import { Badge } from "@/components/ui/badge";

const productBadgeVariants = new Map([
  ["Best Seller", "accent"],
  ["New Arrival", "success"],
  ["Sale", "secondary"],
]);

export function ProductBadge({ label, className }) {
  return (
    <Badge
      className={className}
      variant={productBadgeVariants.get(label) ?? "neutral"}
    >
      {label}
    </Badge>
  );
}

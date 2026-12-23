import Link from "next/link";
import { Button } from "@/components/ui/button";

export function EmptyState({ icon: Icon, title, description, actionLabel, actionHref, onAction }) {
  return (
    <div className="flex flex-col items-center justify-center border border-gray-300 bg-gray-100 px-6 py-16 text-center">
      {Icon && (
        <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-white text-primary-500 shadow-sm">
          <Icon className="h-5 w-5" />
        </span>
      )}
      <h3 className="font-display text-lg font-bold text-primary-500">{title}</h3>
      {description && (
        <p className="mt-2 max-w-md text-sm leading-relaxed text-gray-600">
          {description}
        </p>
      )}
      {actionLabel && actionHref && (
        <Button asChild className="mt-6">
          <Link href={actionHref}>{actionLabel}</Link>
        </Button>
      )}
      {actionLabel && !actionHref && onAction && (
        <Button onClick={onAction} className="mt-6">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

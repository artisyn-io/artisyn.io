import * as React from "react";

import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  title: string;
  description?: React.ReactNode;
  /** Optional icon element rendered above the title. */
  icon?: React.ReactNode;
  /** Optional call-to-action slot (e.g. a button or link). */
  action?: React.ReactNode;
  className?: string;
}

/** Reusable empty state for lists, searches and other content areas. */
export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      role="status"
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-white px-6 py-12 text-center",
        className,
      )}
    >
      {icon && (
        <div
          className="mb-3 text-gray-300 [&_svg]:h-8 [&_svg]:w-8"
          aria-hidden="true"
        >
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-gray-900">{title}</h3>
      {description && (
        <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-gray-500">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

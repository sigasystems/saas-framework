import type { ReactNode } from "react";

import { cn } from "cn";

interface PageSectionProps {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function PageSection({
  title,
  description,
  actions,
  children,
  className,
}: PageSectionProps) {
  return (
    <section className={cn("w-full space-y-4", className)}>
      {(title || description || actions) && (
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            {title && (
              <h2 className="text-foreground text-base font-semibold tracking-tight sm:text-lg">
                {title}
              </h2>
            )}
            {description && (
              <p className="text-muted-foreground text-xs sm:text-sm">{description}</p>
            )}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

import { Link } from "@tanstack/react-router";
import { Fragment, type ComponentProps, type ReactNode } from "react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { cn } from "@/lib/utils/cn";

type BackLinkTo = ComponentProps<typeof Link>["to"];

export type PageBreadcrumbItem =
  | { label: string; to: BackLinkTo }
  | { current: true; label: string };

interface PageTitleBarProps {
  actions?: ReactNode;
  className?: string;
  /** Plain list page title. Not shown when `breadcrumbs` has items. */
  title?: string;
  /** Rendered inline after the plain `title` (e.g. a primary CTA beside the heading). */
  titleTrailing?: ReactNode;
  /** Parent list + current page trail; when set (non-empty), replaces the simple title row. */
  breadcrumbs?: PageBreadcrumbItem[];
  subtitle?: ReactNode;
  description?: ReactNode;
}

/**
 * Page title row with optional primary actions, optional breadcrumb trail, and optional
 * subtitle/description. Plain `title` keeps list pages aligned across routes; `breadcrumbs`
 * is for detail/task pages (see **`spa-standard-patterns`**).
 */
export function PageTitleBar({
  actions,
  breadcrumbs,
  className,
  description,
  subtitle,
  title,
  titleTrailing,
}: PageTitleBarProps) {
  const hasBreadcrumbs = breadcrumbs != null && breadcrumbs.length > 0;
  const hasTitle = title != null && title !== "";
  const hasMeta = subtitle != null || description != null;

  if (!hasBreadcrumbs && !hasTitle && !hasMeta && actions == null && titleTrailing == null) {
    return null;
  }

  const primary = hasBreadcrumbs ? (
    <Breadcrumb>
      <BreadcrumbList className="gap-2 text-2xl font-bold tracking-tight sm:gap-3">
        {breadcrumbs.map((item, index) => {
          const isLast = index === breadcrumbs.length - 1;
          const showSep = !isLast;

          return (
            <Fragment key={`${item.label}-${index}`}>
              <BreadcrumbItem>
                {"to" in item ? (
                  <BreadcrumbLink asChild className="text-muted-foreground hover:text-foreground">
                    <Link to={item.to}>{item.label}</Link>
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage className="font-bold text-foreground">
                    {item.label}
                  </BreadcrumbPage>
                )}
              </BreadcrumbItem>
              {showSep ? (
                <BreadcrumbSeparator className="text-muted-foreground [&>svg]:size-6" />
              ) : null}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  ) : hasTitle ? (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
      {titleTrailing ?? null}
    </div>
  ) : null;

  const showTitleRow = primary != null || actions != null;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {showTitleRow ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {primary != null ? (
            <div className="flex min-h-9 min-w-0 items-center">{primary}</div>
          ) : (
            <div aria-hidden className="min-h-9 min-w-0 flex-1" />
          )}
          {actions != null ? (
            <div className="flex min-h-9 shrink-0 flex-wrap items-center gap-2">{actions}</div>
          ) : null}
        </div>
      ) : null}
      {subtitle ? <p className="text-muted-foreground font-mono text-sm">{subtitle}</p> : null}
      {description ? (
        <p className="text-muted-foreground mt-1 max-w-2xl text-sm">{description}</p>
      ) : null}
    </div>
  );
}

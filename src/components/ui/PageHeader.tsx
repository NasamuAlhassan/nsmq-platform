import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  actions?: ReactNode;
};

export function PageHeader({
  title,
  description,
  backHref,
  backLabel = "Back",
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        {backHref && (
          <a href={backHref} className="text-sm text-slate-500 hover:text-nsmq-navy">
            ← {backLabel}
          </a>
        )}
        <h1
          className={`font-heading text-2xl font-bold text-nsmq-navy sm:text-3xl ${
            backHref ? "mt-2" : ""
          }`}
        >
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
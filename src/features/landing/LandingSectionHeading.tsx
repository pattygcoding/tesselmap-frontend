import type { ReactNode } from 'react';

interface LandingSectionHeadingProps {
  tag: string;
  title: string;
  description?: string;
  /** Optional DOM id so section navigation can move focus to the heading. */
  headingId?: string;
  /** Optional right-aligned action, e.g. a link to the full gallery. */
  action?: ReactNode;
}

/** Shared section header for the landing page: eyebrow tag, heading, and lead copy. */
export function LandingSectionHeading({
  tag,
  title,
  description,
  headingId,
  action,
}: LandingSectionHeadingProps) {
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-2xl">
        <p className="eyebrow inline-flex border border-mean-500/40 bg-mean-500/10 px-2.5 py-1">
          {tag}
        </p>
        <h2
          id={headingId}
          tabIndex={headingId ? -1 : undefined}
          className="mt-4 text-3xl font-extrabold tracking-tight text-paper sm:text-4xl"
        >
          {title}
        </h2>
        {description && (
          <p className="mt-3 text-base leading-relaxed text-paper-muted">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

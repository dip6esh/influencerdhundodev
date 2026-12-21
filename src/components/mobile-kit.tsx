import { Link } from "@tanstack/react-router";
import { ArrowRight, type LucideIcon } from "lucide-react";

/*
 * Shared pieces of the phone screens (below the sm breakpoint): the home page, the About page and the
 * Discover page. One type scale and one set of small building blocks, so every phone screen feels
 * like the same app.
 *
 * Type scale (phones). Every text on these screens is one of these, nothing in between:
 *   display  ~41px   the big statements (hero, core message)
 *   title    32px    section titles and the dark statement
 *   heading  24px    step titles, card headings
 *   body     16px    descriptions, questions, fields, buttons
 *   small    14px    pills and small labels
 *   caption  12px    tab bar and fine print
 * Spacing follows the desktop page: big type, wide gaps between sections, roomy cards.
 */
export const DISPLAY =
  "font-display text-[clamp(2.1rem,10.4vw,2.6rem)] leading-[1.02] tracking-[-0.02em] font-semibold";
export const TITLE = "font-display text-[2rem] leading-[1.1] tracking-[-0.015em] font-semibold";
export const HEADING = "font-display text-2xl leading-snug font-semibold";

export const PEACH = "bg-[color-mix(in_oklab,var(--saffron)_13%,var(--background))]";

export function Dot() {
  return <span className="text-primary">.</span>;
}

export function SectionHead({ title, href, hash }: { title: string; href?: "/discover"; hash?: string }) {
  return (
    <div className="mb-6 flex items-baseline justify-between gap-3">
      <h2 className={TITLE}>
        {title}
        <Dot />
      </h2>
      {href ? (
        <Link
          to={href}
          {...(hash ? { hash } : {})}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-saffrondeep"
        >
          View all <ArrowRight className="size-3.5" />
        </Link>
      ) : null}
    </div>
  );
}

/** A search-card row: a leading icon, then the field. */
export function Row({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <div className="relative flex items-center gap-3 px-2">
      <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** A row that swipes sideways. */
export function Rail({ children }: { children: React.ReactNode }) {
  return (
    <div className="-mx-5 -mb-2 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {children}
    </div>
  );
}

import { Link } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  Compass,
  HeartHandshake,
  Target,
  User,
} from "lucide-react";
import { CTA, PILLARS, PILLARS_TITLE, SERVE, STORY } from "@/lib/about-content";
import { DISPLAY, Dot, HEADING, SectionHead, TITLE } from "@/components/mobile-kit";
import { cn } from "@/lib/utils";

/*
 * Phone About screen (below the sm breakpoint). The same app-style language as the phone home:
 * a saffron brand box up top with the actions in a white card, roomy cards, one dark band, and a
 * closing band. Same words as the desktop page (see lib/about-content). The desktop page is untouched.
 */

type Props = {
  creatorTarget: string;
  hasProfile: boolean;
};

export function MobileAbout({ creatorTarget, hasProfile }: Props) {
  return (
    <div className="pb-16 text-foreground">
      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section className="px-4 pt-1">
        <div className="relative rounded-[2.25rem] bg-gradient-to-br from-saffron via-saffronhover to-[color-mix(in_oklab,var(--saffron)_62%,black)] px-4 pt-10 pb-4 shadow-pop">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2.25rem]">
            <div className="absolute -top-24 -left-20 size-64 rounded-full bg-white/20 blur-3xl" />
            <div className="absolute -right-24 bottom-10 size-64 rounded-full bg-black/15 blur-3xl" />
          </div>

          <div className="relative px-2">
            <h1 className={cn(DISPLAY, "text-white")}>
              <span className="block">Connecting </span>
              <span className="block">businesses </span>
              <span className="block">with relevant </span>
              <span className="block">influencers. </span>
              <span className="block">Directly.</span>
            </h1>
            <p className="mt-5 text-base leading-snug font-medium text-white/90">
              No agency. No commission. No middlemen.
            </p>
          </div>

          <div className="relative mt-8 space-y-2.5 rounded-3xl bg-card p-3.5 shadow-card">
            <Link
              to="/discover"
              className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-primary-foreground transition-transform active:scale-[0.97]"
            >
              <Compass className="size-5" />
              Explore Creators
            </Link>
            <Link
              to={creatorTarget}
              className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-secondary text-base font-semibold text-foreground transition-transform active:scale-[0.97]"
            >
              <User className="size-5" />
              {hasProfile ? "Go to Dashboard" : "Join as a Creator"}
            </Link>
          </div>
        </div>
      </section>

      <div className="space-y-24 px-5 pt-24">
        {/* ── Our story ───────────────────────────────────────────── */}
        <section>
          <SectionHead title="Our Story" />
          <div className="rounded-[2rem] bg-card px-6 py-8 shadow-card ring-1 ring-border">
            <p className="text-base font-semibold text-saffrondeep">{STORY.lead}</p>
            <h3 className={cn(HEADING, "mt-5")}>{STORY.title}</h3>
            <div className="mt-5 space-y-4 text-base leading-relaxed text-muted-foreground">
              <p className="text-foreground">{STORY.intro}</p>
              <p>{STORY.problem}</p>
              <p>
                <strong className="font-semibold text-foreground">{STORY.strong}</strong> {STORY.rest}
              </p>
            </div>
          </div>
        </section>

        {/* ── The core pillars: the dark band ──────────────────────── */}
        <section className="-mx-5 bg-foreground px-5 py-16 text-background">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-background/10 text-primary">
            <Target className="size-6" />
          </span>
          <h2 className={cn(TITLE, "mx-auto mt-6 max-w-[16ch] text-center text-balance")}>
            {PILLARS_TITLE}
            <Dot />
          </h2>
          <div className="mt-10 space-y-3">
            {PILLARS.map(({ icon: Icon, title, text }, i) => (
              <article key={title} className="rounded-[2rem] bg-background/[0.06] p-6 ring-1 ring-background/15">
                <div className="flex items-start justify-between">
                  <span className="flex size-12 items-center justify-center rounded-full bg-background/10 text-primary">
                    <Icon className="size-5" />
                  </span>
                  <span aria-hidden="true" className="font-display text-3xl leading-none font-semibold text-background/20">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className={cn(HEADING, "mt-8")}>{title}</h3>
                <p className="mt-3 text-base leading-relaxed text-background/70">{text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* ── Who we serve ────────────────────────────────────────── */}
        <section>
          <SectionHead title="Who We Serve" />
          <h3 className={HEADING}>{SERVE.title}</h3>
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">{SERVE.text}</p>

          <div className="mt-8 space-y-3">
            <article className="rounded-[2rem] bg-secondary p-6">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-card text-foreground shadow-card ring-1 ring-border">
                <Building2 className="size-5" />
              </span>
              <h3 className={cn(HEADING, "mt-6")}>{SERVE.business.title}</h3>
              <p className="mt-3 text-base leading-relaxed text-muted-foreground">{SERVE.business.text}</p>
              <ul className="mt-6 space-y-3 text-base font-medium">
                {SERVE.business.points.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-saffrondeep" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/discover"
                className="mt-8 flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-foreground text-base font-semibold text-background transition-transform active:scale-[0.97]"
              >
                Start browsing creators <ArrowUpRight className="size-4" />
              </Link>
            </article>

            <article className="rounded-[2rem] bg-foreground p-6 text-background">
              <span className="flex size-12 items-center justify-center rounded-2xl bg-background/10 text-primary">
                <User className="size-5" />
              </span>
              <h3 className={cn(HEADING, "mt-6")}>{SERVE.creator.title}</h3>
              <p className="mt-3 text-base leading-relaxed text-background/70">{SERVE.creator.text}</p>
              <ul className="mt-6 space-y-3 text-base font-medium">
                {SERVE.creator.points.map((point) => (
                  <li key={point} className="flex items-start gap-3">
                    <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-primary" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
              <Link
                to={creatorTarget}
                className="mt-8 flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-primary-foreground transition-transform active:scale-[0.97]"
              >
                {hasProfile ? "Go to Dashboard" : "Create your creator profile"} <ArrowUpRight className="size-4" />
              </Link>
            </article>
          </div>
        </section>

        {/* ── Get in touch: the closing band, scaled for phones ───── */}
        <section className="relative isolate -mx-5 overflow-hidden bg-gradient-to-b from-background via-secondary to-background">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            <div className="hero-dots cta-dots absolute inset-0" />
          </div>
          <div className="px-5 py-14 text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-card px-4 py-2.5 text-sm font-semibold shadow-card ring-1 ring-border">
              <HeartHandshake className="size-4" /> {CTA.badge}
            </span>
            <h2 className="mx-auto mt-8 max-w-[9ch] font-display text-[clamp(2.75rem,14vw,3.5rem)] leading-[0.98] font-semibold tracking-[-0.02em] text-balance">
              {CTA.title}
              <Dot />
            </h2>
            <p className="mx-auto mt-6 max-w-[34ch] text-base leading-relaxed text-muted-foreground">{CTA.text}</p>
            <div className="mt-10 flex flex-col items-center gap-3">
              <a
                href={CTA.email}
                className="inline-flex min-h-14 w-full max-w-xs items-center justify-center rounded-full bg-primary px-9 text-base font-semibold text-primary-foreground transition-transform active:scale-[0.97]"
              >
                Email Support Team
              </a>
              <Link
                to="/discover"
                className="inline-flex min-h-14 w-full max-w-xs items-center justify-center rounded-full px-9 text-base font-semibold text-foreground ring-2 ring-foreground transition-transform active:scale-[0.97]"
              >
                Browse Directory
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

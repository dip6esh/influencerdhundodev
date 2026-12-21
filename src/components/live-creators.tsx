import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  EMPTY_FILTERS,
  filterCreators,
  formatFollowers,
  formatPrice,
  getCreatorProfileSlug,
  type Creator,
} from "@/lib/directory-data";
import { prefersReducedMotion } from "@/components/motion";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Clock,
  Search,
  User,
} from "lucide-react";

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

/* ------------------------------------------------------------------ */
/* Number that counts to its new value instead of jumping               */
/* ------------------------------------------------------------------ */

function TickNumber({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setShown(value);
      from.current = value;
      return;
    }
    const start = from.current;
    const t0 = performance.now();
    let id = 0;
    const step = (now: number) => {
      const t = clamp((now - t0) / 450);
      const eased = 1 - Math.pow(1 - t, 3);
      const v = Math.round(start + (value - start) * eased);
      setShown(v);
      from.current = v;
      if (t < 1) id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [value]);

  return <span className="tabular-nums">{shown}</span>;
}

/* ------------------------------------------------------------------ */
/* Horizontal scroller: swipe + snap on touch, drag with momentum on mouse */
/* ------------------------------------------------------------------ */

function DragScroller({
  scrollerRef,
  children,
}: {
  scrollerRef: React.RefObject<HTMLDivElement | null>;
  children: ReactNode;
}) {
  const state = useRef({ down: false, moved: false, startX: 0, startLeft: 0, lastX: 0, lastT: 0, v: 0, raf: 0 });

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const s = state.current;

    const stopMomentum = () => {
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      stopMomentum();
      s.down = true;
      s.moved = false;
      s.startX = e.clientX;
      s.startLeft = el.scrollLeft;
      s.lastX = e.clientX;
      s.lastT = performance.now();
      s.v = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!s.down) return;
      const dx = e.clientX - s.startX;
      if (!s.moved && Math.abs(dx) > 5) {
        s.moved = true;
        el.style.cursor = "grabbing";
        el.setPointerCapture(e.pointerId);
      }
      if (!s.moved) return;
      el.scrollLeft = s.startLeft - dx;
      const now = performance.now();
      const dt = Math.max(1, now - s.lastT);
      // Smoothed velocity in px/ms (positive = scrolling right).
      s.v = 0.8 * s.v + 0.2 * ((s.lastX - e.clientX) / dt);
      s.lastX = e.clientX;
      s.lastT = now;
    };
    const onUp = () => {
      if (!s.down) return;
      s.down = false;
      el.style.cursor = "";
      if (!s.moved) return;
      // Let it glide, slowing down like it has weight.
      let last = performance.now();
      const glide = (now: number) => {
        const dt = Math.min(now - last, 50);
        last = now;
        el.scrollLeft += s.v * dt;
        s.v *= Math.exp(-dt / 320);
        const atEdge = el.scrollLeft <= 0 || el.scrollLeft >= el.scrollWidth - el.clientWidth - 1;
        if (Math.abs(s.v) > 0.02 && !atEdge) s.raf = requestAnimationFrame(glide);
      };
      s.raf = requestAnimationFrame(glide);
    };
    // A drag must not count as a click on the card under the cursor.
    const onClickCapture = (e: MouseEvent) => {
      if (s.moved) {
        e.preventDefault();
        e.stopPropagation();
        s.moved = false;
      }
    };

    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("click", onClickCapture, true);
    el.addEventListener("wheel", stopMomentum, { passive: true });
    return () => {
      stopMomentum();
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("click", onClickCapture, true);
      el.removeEventListener("wheel", stopMomentum);
    };
  }, [scrollerRef]);

  return <>{children}</>;
}

/* ------------------------------------------------------------------ */
/* Creator card that behaves like a physical object                     */
/* ------------------------------------------------------------------ */

export function LiveCreatorCard({ creator, index }: { creator: Creator; index: number }) {
  const cardRef = useRef<HTMLAnchorElement>(null);
  const raf = useRef(0);

  const onMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty("--rx", `${((0.5 - py) * 12).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${((px - 0.5) * 14).toFixed(2)}deg`);
      el.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
      el.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
    });
  };
  const onLeave = () => {
    cancelAnimationFrame(raf.current);
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  const place = [creator.locality, creator.city].filter(Boolean).join(", ");

  return (
    <li
      className="live-card-in w-[13.5rem] shrink-0 snap-start sm:w-60"
      style={{ animationDelay: `${Math.min(index, 8) * 70}ms` } as CSSProperties}
    >
      <Link
        ref={cardRef}
        to="/creators/$creatorId"
        params={{ creatorId: getCreatorProfileSlug(creator) }}
        draggable={false}
        onDragStart={(e) => e.preventDefault()}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        aria-label={`${creator.name}, ${place}. View profile`}
        className="live-card group relative block aspect-[3/4] overflow-hidden rounded-2xl bg-secondary shadow-card ring-1 ring-border outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {creator.photo ? (
          <img
            src={creator.photo}
            alt=""
            loading="lazy"
            width={816}
            height={1088}
            draggable={false}
            className="absolute inset-0 size-full scale-[1.02] object-cover transition-transform duration-700 ease-out group-hover:scale-110"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-muted-foreground/40">
            <User className="size-16" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />

        {/* Light that follows the cursor across the card */}
        <div
          aria-hidden="true"
          className="live-card-glare pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />

        <span className="absolute top-3 left-3 rounded-full bg-card px-3 py-1 text-xs font-semibold text-foreground">
          {creator.categories[0] ?? "Creator"}
        </span>

        {/* Always visible: who + where */}
        <div className="absolute inset-x-0 bottom-0 p-4 transition-transform duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] [@media(hover:hover)]:group-hover:-translate-y-[4.25rem]">
          <h3 className="truncate font-display text-lg leading-tight font-semibold text-white">{creator.name}</h3>
          <p className="mt-0.5 truncate text-sm text-white/85">{place}</p>
          <p className="mt-2 text-sm font-semibold text-white [@media(hover:hover)]:hidden">
            From {formatPrice(creator.startingPrice)}
          </p>
        </div>

        {/* Peek: slides up on hover with the numbers a business cares about */}
        <div className="absolute inset-x-0 bottom-0 hidden translate-y-full p-4 transition-transform duration-500 ease-[cubic-bezier(0.2,0.7,0.2,1)] group-hover:translate-y-0 group-focus-visible:translate-y-0 [@media(hover:hover)]:block">
          <div className="flex items-center gap-2 text-xs font-semibold text-white/90">
            <span className="rounded-md bg-white/15 px-2 py-1 backdrop-blur-sm">
              {formatFollowers(creator.followers)} followers
            </span>
            {creator.turnaround ? (
              <span className="inline-flex items-center gap-1 rounded-md bg-white/15 px-2 py-1 backdrop-blur-sm">
                <Clock className="size-3" />
                {creator.turnaround}
              </span>
            ) : null}
          </div>
          <div className="mt-2.5 flex items-center justify-between">
            <span className="font-display text-xl font-semibold text-white">
              {formatPrice(creator.startingPrice)}
            </span>
            <span className="inline-flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform duration-300 group-hover:rotate-45">
              <ArrowUpRight className="size-4" />
            </span>
          </div>
        </div>
      </Link>
    </li>
  );
}

/* ------------------------------------------------------------------ */
/* The strip under the hero search                                      */
/* ------------------------------------------------------------------ */

// Deterministic shuffle: nobody gets a permanent top spot (no featured / paid placement).
function seededShuffle<T>(list: T[], seed: number): T[] {
  const out = [...list];
  let t = seed >>> 0;
  const rand = () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function LiveCreators({
  creators,
  city,
  category,
  onCity,
  onCategory,
  cities,
  categories,
  onSeeAll,
}: {
  creators: Creator[];
  city: string;
  category: string;
  onCity: (c: string) => void;
  onCategory: (c: string) => void;
  cities: string[];
  categories: string[];
  onSeeAll: () => void;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [gaveUp, setGaveUp] = useState(false);
  // One random order per visit, so everyone gets an equal turn at the front over time.
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31));

  // Creators arrive after the page loads. Show shimmer for a moment, then an honest empty state.
  useEffect(() => {
    const t = window.setTimeout(() => setGaveUp(true), 3500);
    return () => window.clearTimeout(t);
  }, []);

  const filtered = Boolean(city || category);

  // Creators only show up when someone searches for them.
  const matches = useMemo(() => {
    if (!filtered) return [];
    return seededShuffle(filterCreators(creators, { ...EMPTY_FILTERS, city, category }), seed);
  }, [creators, city, category, filtered, seed]);

  const loading = filtered && creators.length === 0 && !gaveUp;
  const shown = matches.slice(0, 10);
  const where = [category, city && `in ${city}`].filter(Boolean).join(" ");

  const scrollBy = (dir: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(240, el.clientWidth * 0.8), behavior: "smooth" });
  };

  return (
    <section aria-label="Creator search results" className="page-container pb-14 md:pb-20">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div aria-live="polite">
          <p className="font-display text-2xl font-semibold md:text-3xl">
            {!filtered ? (
              "Who are you looking for?"
            ) : loading ? (
              "Finding creators…"
            ) : matches.length === 0 ? (
              <>No creators {where} yet</>
            ) : (
              <>
                <TickNumber value={matches.length} /> {matches.length === 1 ? "creator" : "creators"}
                <span className="text-muted-foreground"> {where}</span>
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {filtered && shown.length > 0 ? (
            <>
              <button
                type="button"
                onClick={() => scrollBy(-1)}
                aria-label="Scroll creators left"
                className="press hidden size-11 items-center justify-center rounded-full bg-secondary text-foreground transition-colors hover:bg-foreground hover:text-background md:inline-flex"
              >
                <ArrowLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollBy(1)}
                aria-label="Scroll creators right"
                className="press hidden size-11 items-center justify-center rounded-full bg-secondary text-foreground transition-colors hover:bg-foreground hover:text-background md:inline-flex"
              >
                <ArrowRight className="size-4" />
              </button>
            </>
          ) : null}
          <Link
            to="/discover"
            onClick={onSeeAll}
            className="press inline-flex min-h-11 items-center gap-2 rounded-full bg-foreground px-5 text-sm font-semibold text-background hover:bg-foreground/85"
          >
            {filtered ? "See all" : "Browse all creators"}
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>

      {/* Quick category chips: tap one and the strip reshuffles */}
      <div
        role="group"
        aria-label="Filter by category"
        className="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      >
        {categories.map((c) => {
          const active = category === c;
          return (
            <button
              key={c}
              type="button"
              aria-pressed={active}
              onClick={() => onCategory(active ? "" : c)}
              className={cn(
                "press inline-flex min-h-10 shrink-0 items-center rounded-full px-4 text-sm font-semibold transition-[background-color,color,transform] duration-300",
                active
                  ? "bg-foreground text-background"
                  : "bg-secondary text-foreground hover:-translate-y-0.5 hover:bg-foreground/10",
              )}
            >
              {c}
            </button>
          );
        })}
      </div>

      {/* Fixed height so nothing jumps while results swap */}
      <div className="relative mt-6 min-h-[23rem] sm:min-h-[24.5rem]">
        {!filtered ? (
          <div className="flex min-h-[20rem] flex-col items-center justify-center gap-6 rounded-3xl border-2 border-dashed border-input p-8 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-secondary">
              <Search className="size-6" />
            </span>
            <p className="max-w-[30ch] font-display text-2xl font-semibold">
              Pick a city or a category and creators appear here.
            </p>
            <div className="flex max-w-xl flex-wrap justify-center gap-2">
              {cities.slice(0, 8).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onCity(c)}
                  className="press inline-flex min-h-10 items-center rounded-full bg-secondary px-4 text-sm font-semibold text-foreground transition-[background-color,color,transform] duration-300 hover:-translate-y-0.5 hover:bg-foreground hover:text-background"
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div
            ref={scrollerRef}
            className="no-scrollbar -mx-5 cursor-grab overflow-x-auto overscroll-x-contain px-5 pb-6 select-none sm:mx-0 sm:px-0 [@media(pointer:coarse)]:snap-x [@media(pointer:coarse)]:snap-mandatory"
          >
            <DragScroller scrollerRef={scrollerRef}>
              {loading ? (
                <ul className="flex gap-4" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((i) => (
                    <li key={i} className="w-[13.5rem] shrink-0 sm:w-60">
                      <div className="skeleton-shimmer aspect-[3/4] rounded-2xl bg-secondary" />
                    </li>
                  ))}
                </ul>
              ) : shown.length === 0 ? (
                <div className="live-card-in flex min-h-[20rem] flex-col items-center justify-center gap-4 rounded-3xl bg-secondary p-8 text-center">
                  <p className="max-w-[32ch] font-display text-2xl font-semibold">Nobody here yet. Try another search.</p>
                  <div className="flex flex-wrap justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        onCity("");
                        onCategory("");
                      }}
                      className="press inline-flex min-h-11 items-center rounded-full bg-foreground px-6 text-sm font-semibold text-background"
                    >
                      Clear search
                    </button>
                    <Link
                      to="/creator/register"
                      className="press inline-flex min-h-11 items-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-saffronhover"
                    >
                      I'm a creator
                    </Link>
                  </div>
                </div>
              ) : (
                <ul key={`${city}|${category}`} className="flex gap-4">
                  {shown.map((c, i) => (
                    <LiveCreatorCard key={c.id} creator={c} index={i} />
                  ))}
                  {matches.length > shown.length ? (
                    <li
                      className="live-card-in w-[13.5rem] shrink-0 snap-start sm:w-60"
                      style={{ animationDelay: `${Math.min(shown.length, 8) * 70}ms` } as CSSProperties}
                    >
                      <Link
                        to="/discover"
                        onClick={onSeeAll}
                        draggable={false}
                        className="press group flex aspect-[3/4] flex-col items-center justify-center gap-3 rounded-2xl bg-foreground p-6 text-center text-background"
                      >
                        <span className="font-display text-4xl font-semibold">+{matches.length - shown.length}</span>
                        <span className="text-sm font-semibold text-background/75">more creators</span>
                        <span className="inline-flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform duration-300 group-hover:rotate-45">
                          <ArrowUpRight className="size-5" />
                        </span>
                      </Link>
                    </li>
                  ) : null}
                </ul>
              )}
            </DragScroller>
          </div>
        )}
      </div>
    </section>
  );
}

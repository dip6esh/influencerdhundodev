import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { CreatorCard } from "@/components/creator-card";
import { DriftRow } from "@/components/drift-row";
import { MobileDiscover } from "@/components/mobile-discover";
import { Chip, DropdownSelect, Field, Label, TextInput } from "@/components/ui-kit";
import {
  CountUp,
  HeroStage,
  Magnetic,
  Reveal,
  SplitWords,
  useScrollFrame,
  useScrollVars,
  type Floater,
} from "@/components/motion";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";
import { useAppState } from "@/lib/app-state";
import {
  Camera,
  ChevronDown,
  Clapperboard,
  Clock,
  Dumbbell,
  MapPin,
  Plane,
  RotateCcw,
  Search,
  Shirt,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Store,
  Tag,
  User,
  Users,
  UtensilsCrossed,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  CATEGORIES,
  CITIES,
  COLLAB_TYPES,
  CONTENT_TYPES,
  EMPTY_FILTERS,
  LANGUAGES,
  filterCreators,
  formatCollabType,
  formatFollowers,
  formatPrice,
} from "@/lib/directory-data";

export const Route = createFileRoute("/discover")({
  head: () => ({
    meta: [
      { title: "Find Relevant Influencers & Content Creators — Influencer Dhundo" },
      {
        name: "description",
        content:
          "Discover and connect directly with local Instagram creators and influencers across India. Filter by city, category, follower count, and budget.",
      },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "Find Relevant Influencers & Content Creators — Influencer Dhundo" },
      {
        property: "og:description",
        content: "Filter and connect directly with creators by location, niche, audience size, and budget with 0% commission.",
      },
      { property: "og:image", content: "https://www.influencerdhundo.com/logo.png" },
      { property: "og:url", content: "https://www.influencerdhundo.com/discover" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Find Relevant Influencers & Content Creators — Influencer Dhundo" },
      {
        name: "twitter:description",
        content: "Filter and connect directly with creators by location, niche, audience size, and budget with 0% commission.",
      },
      { name: "twitter:image", content: "https://www.influencerdhundo.com/logo.png" },
    ],
    links: [
      { rel: "canonical", href: "https://www.influencerdhundo.com/discover" },
    ],
  }),
  component: Discover,
});

// The navbar is 84px tall (20px top padding + 64px pill). The results bar sits 12px below it while the
// navbar is showing, and 12px from the top edge while the navbar has slid away.
const NAV_BOTTOM_GAP_WIDE = 96;
const NAV_BOTTOM_GAP_PHONE = 76; // phone top bar: 8px + 56px, then the same 12px
const navBottomGap = () =>
  typeof window !== "undefined" && window.innerWidth < 640 ? NAV_BOTTOM_GAP_PHONE : NAV_BOTTOM_GAP_WIDE;
const NAV_HIDDEN_GAP = 12;

const SORT_OPTIONS: { label: string; value: SortOptionValue }[] = [
  { label: "Best match", value: "default" },
  { label: "Best value", value: "value" },
  { label: "Price: low to high", value: "price-asc" },
  { label: "Price: high to low", value: "price-desc" },
  { label: "Followers: high to low", value: "followers-desc" },
  { label: "Nano & micro first", value: "followers-asc" },
  { label: "Fastest delivery", value: "turnaround-asc" },
  { label: "Newly joined", value: "newest" },
];

type SortOptionValue =
  | "default"
  | "value"
  | "followers-desc"
  | "followers-asc"
  | "price-asc"
  | "price-desc"
  | "turnaround-asc"
  | "newest";

// Same floating tiles as the home hero.
const HERO_FLOATERS: Floater[] = [
  { icon: Camera, className: "left-[5%] top-[22%]", depth: 26, delay: 0 },
  { icon: MapPin, className: "left-[2.5%] top-[50%]", depth: -16, delay: 1.2 },
  { icon: Store, className: "right-[6%] top-[20%]", depth: -24, delay: 0.9 },
  { icon: Clapperboard, className: "right-[2.5%] top-[48%]", depth: 18, delay: 0.3 },
];

const POPULAR_CITIES = [
  "Surat",
  "Mumbai",
  "Ahmedabad",
  "Delhi",
  "Bangalore",
  "Pune",
  "Jaipur",
  "Hyderabad",
  "Indore",
  "Lucknow",
  "Chandigarh",
  "Kolkata",
].filter((c) => (CITIES as readonly string[]).includes(c));

const POPULAR_CATEGORIES = [
  "Food",
  "Fashion",
  "Beauty",
  "Fitness",
  "Lifestyle",
  "Travel",
  "Technology",
  "Entertainment",
].filter((c) => (CATEGORIES as readonly string[]).includes(c));

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Food: UtensilsCrossed,
  Fashion: Shirt,
  Beauty: Sparkles,
  Fitness: Dumbbell,
  Lifestyle: Tag,
  Travel: Plane,
  Technology: Smartphone,
  Entertainment: Clapperboard,
};

/** Same pill as the home page section titles. */
function PillTitle({ children, as: Tag = "h2" }: { children: string; as?: "h2" | "h3" }) {
  return (
    <Tag className="inline-flex max-w-full items-center rounded-full bg-card px-6 py-2.5 font-display text-2xl leading-none font-semibold shadow-card ring-1 ring-border md:px-8 md:py-3.5 md:text-4xl">
      {children}
      <span className="text-primary">.</span>
    </Tag>
  );
}

/**
 * "Browse by category" and "Or by city", identical to the home page: two rows per group that drift
 * in opposite directions as you scroll (on phones and tablets they are also swipeable).
 */
function BrowseSection({
  onCategory,
  onCity,
}: {
  onCategory: (category: string) => void;
  onCity: (city: string) => void;
}) {
  const cats = useScrollVars<HTMLDivElement>();
  const cities = useScrollVars<HTMLDivElement>();
  const half = Math.ceil(POPULAR_CITIES.length / 2);
  const cityRows = [POPULAR_CITIES.slice(0, half), POPULAR_CITIES.slice(half)];
  const catHalf = Math.ceil(POPULAR_CATEGORIES.length / 2);
  const catRows = [POPULAR_CATEGORIES.slice(0, catHalf), POPULAR_CATEGORIES.slice(catHalf)];

  const categoryChip = (c: string) => (
    <BrowseChip key={c} icon={CATEGORY_ICONS[c] ?? Sparkles} label={c} onClick={() => onCategory(c)} />
  );
  const cityChip = (c: string) => <BrowseChip key={c} icon={MapPin} label={c} onClick={() => onCity(c)} />;

  return (
    <div className="pt-8 md:pt-12">
      <Reveal y={16} className="flex justify-end">
        <PillTitle>Browse by category</PillTitle>
      </Reveal>

      {/* Phones and tablets: the same two rows, sliding sideways as you scroll (and swipeable) */}
      <div className="mt-10 space-y-3 md:mt-14 lg:hidden">
        {catRows.map((row, ri) => (
          <DriftRow key={ri} align="end" reverse={!!ri}>
            {row.map(categoryChip)}
          </DriftRow>
        ))}
      </div>

      {/* Wide screens: two right-aligned rows drifting in opposite directions as the page scrolls past */}
      <div ref={cats} className="mt-14 hidden space-y-3 lg:block">
        {catRows.map((row, ri) => (
          <div
            key={ri}
            className="flex justify-end gap-3 will-change-transform"
            style={{
              transform: `translate3d(calc((0.5 - var(--s, 0.5)) * ${ri ? 1 : -1} * 120px), 0, 0)`,
            }}
          >
            {row.map(categoryChip)}
          </div>
        ))}
      </div>

      <Reveal y={16} className="mt-20 flex justify-start md:mt-28">
        <PillTitle as="h3">Or by city</PillTitle>
      </Reveal>

      {/* Phones and tablets: the same two rows, sliding the other way */}
      <div className="mt-10 space-y-3 md:mt-14 lg:hidden">
        {cityRows.map((row, ri) => (
          <DriftRow key={ri} align="start" reverse={!ri}>
            {row.map(cityChip)}
          </DriftRow>
        ))}
      </div>

      {/* Wide screens: two rows that drift in opposite directions as the page scrolls past */}
      <div ref={cities} className="mt-14 hidden space-y-3 lg:block">
        {cityRows.map((row, ri) => (
          <div
            key={ri}
            className="flex justify-start gap-3 will-change-transform"
            style={{
              transform: `translate3d(calc((0.5 - var(--s, 0.5)) * ${ri ? -1 : 1} * 120px), 0, 0)`,
            }}
          >
            {row.map(cityChip)}
          </div>
        ))}
      </div>
    </div>
  );
}

function BrowseChip({
  icon: Icon,
  label,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-secondary px-6 font-display text-lg font-semibold text-foreground transition-[transform,background-color,color] duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)] hover:-translate-y-1 hover:bg-foreground hover:text-background active:scale-95"
    >
      <Icon className="size-4 text-muted-foreground transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-125 group-hover:text-background/70" />
      {label}
    </button>
  );
}

/** Toggle chip with an icon, for the quick filters above the results. */
function QuickChip({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-[transform,background-color,color,box-shadow] duration-300 ease-[cubic-bezier(0.3,1.4,0.5,1)] hover:-translate-y-0.5 active:scale-95",
        active
          ? "bg-foreground font-semibold text-background"
          : "bg-card text-foreground/80 ring-1 ring-input hover:bg-secondary hover:text-foreground",
      )}
    >
      <Icon className="size-4" />
      {label}
    </button>
  );
}

/** A slider with its title and a live value badge, sitting on a soft panel. */
function RangeCard({
  title,
  badge,
  disabled,
  note,
  children,
}: {
  title: string;
  badge: string;
  disabled?: boolean;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-3xl bg-secondary/70 p-5 transition-opacity duration-200 sm:p-6",
        disabled && "opacity-55",
      )}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Label className={disabled ? "text-muted-foreground" : ""}>{title}</Label>
          {note ? (
            <span className="rounded-full bg-card px-2.5 py-0.5 text-xs font-semibold text-muted-foreground ring-1 ring-border">
              {note}
            </span>
          ) : null}
        </div>
        <span
          className={cn(
            "rounded-full px-3.5 py-1 text-sm font-semibold ring-1",
            disabled
              ? "bg-card text-muted-foreground ring-border"
              : "bg-card text-foreground ring-border",
          )}
        >
          {badge}
        </span>
      </div>
      {children}
    </div>
  );
}

function Discover() {
  const {
    creators,
    discoverFilters: filters,
    setDiscoverFilters: setFilters,
    discoverHasSearched,
    setDiscoverHasSearched,
    resetDiscoverFilters,
  } = useAppState();

  const isBarter = filters.collabType === "Barter";

  // Phones get their own app-style Discover (MobileDiscover); sm and up keep the page below, unchanged.
  // Both are in the server HTML (CSS picks one); once mounted, only the one in use stays rendered.
  const [view, setView] = useState<"both" | "phone" | "wide">("both");
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const apply = () => setView(mq.matches ? "wide" : "phone");
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  // Everything beyond city / pincode / category lives in the "more filters" panel.
  const moreCount = [
    filters.followerRange[0] > 500 || filters.followerRange[1] < 300000,
    !isBarter && (filters.budgetRange[0] > 0 || filters.budgetRange[1] < 100000),
    filters.contentTypes.length > 0,
    Boolean(filters.collabType),
    Boolean(filters.locality),
    Boolean(filters.gender),
    Boolean(filters.language),
    Boolean(filters.travel),
    Boolean(filters.products),
    Boolean(filters.fastTurnaround),
  ].filter(Boolean).length;

  const [moreOpen, setMoreOpen] = useState(moreCount > 0);

  const toggleContentType = (type: string) => {
    setFilters((f) => ({
      ...f,
      contentTypes: f.contentTypes.includes(type)
        ? f.contentTypes.filter((v) => v !== type)
        : [...f.contentTypes, type],
    }));
  };

  const resultsRef = useRef<HTMLDivElement>(null);

  // While the page scrolls itself to the results (after a search, or arriving with #results) the results bar
  // must stay put: it would otherwise read that scroll as "reading downward" and slide away, leaving a gap.
  const autoScrollUntil = useRef(0);

  const scrollToResults = (): boolean => {
    const el = resultsRef.current;
    if (!el) return false;
    const absTop = el.getBoundingClientRect().top + window.scrollY;
    // The navbar tucks away after a long scroll down, so then sit close to the top edge; otherwise leave room for it.
    const top = Math.max(0, absTop - (absTop - 24 > 240 ? 24 : navBottomGap()));
    autoScrollUntil.current = performance.now() + 1800;
    if (window.__lenis) window.__lenis.scrollTo(top, { duration: 1 });
    else window.scrollTo({ top, behavior: "smooth" });
    return true;
  };

  const search = () => {
    setDiscoverHasSearched(true);
    // Smoothly scroll down towards the results section for better UX
    setTimeout(() => {
      if (!scrollToResults()) window.scrollBy({ top: 380, behavior: "smooth" });
    }, 60);
  };

  // Arriving from a home-page search (the link carries #results): land on the matching creators.
  useEffect(() => {
    if (typeof window === "undefined" || window.location.hash !== "#results") return;
    const id = window.setTimeout(() => {
      scrollToResults();
    }, 450);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [sortBy, setSortBy] = useState<SortOptionValue>("default");

  // Results bar: slim, keeps its quick filters in a pop-over. While you scroll it follows your finger
  // or wheel 1:1 (down hides it, up brings it back) with no on/off switching, then settles to fully
  // shown or fully hidden a moment after you stop. Written straight to the element, so no re-renders.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const lastY = useRef(0);
  const barOffset = useRef(0);
  const settleTimer = useRef<number | undefined>(undefined);
  const dirAccum = useRef(0);
  const coarse = useRef<boolean | null>(null);

  const applyBar = (offset: number, travel: number, animate: boolean) => {
    const el = barRef.current;
    if (!el) return;
    // `top` always eases (in step with the navbar's own slide); transform and opacity ease only when settling.
    const topEase = "top 500ms cubic-bezier(0.2, 0.7, 0.2, 1)";
    el.style.transition = animate
      ? `${topEase}, transform 320ms cubic-bezier(0.2, 0.7, 0.2, 1), opacity 320ms ease`
      : topEase;
    el.style.transform = `translate3d(0, ${-offset}px, 0)`;
    el.style.opacity = String(Math.max(0, Math.min(1, 1 - offset / (travel * 0.75))));
    el.style.pointerEvents = offset > travel * 0.6 ? "none" : "";
  };

  useScrollFrame((y) => {
    const el = barRef.current;
    const delta = y - lastY.current;
    lastY.current = y;

    if (!el) return;

    // Stay clear of the navbar: sit just under it while it is showing, near the top edge when it is not.
    const navHidden = document.querySelector<HTMLElement>("header.vt-header")?.dataset["hidden"] === "true";
    const topPx = navHidden ? NAV_HIDDEN_GAP : navBottomGap();
    const wantTop = `${topPx}px`;
    if (el.style.top !== wantTop) el.style.top = wantTop;

    // The bar has to travel its own height plus its distance from the top, and a bit more.
    const travel = el.offsetHeight + navBottomGap() + 24;
    // The bar only starts hiding once it has reached its stuck position, i.e. you are reading down through the
    // results. Above that (coming back from the top, or the page scrolling itself to the results) it stays shown.
    const containerTop = resultsRef.current?.getBoundingClientRect().top ?? 0;
    const reachedStuck = containerTop + 8 < topPx - 2;
    const keepVisible = filtersOpen || !reachedStuck || performance.now() < autoScrollUntil.current;

    // Touch scrolling is driven by the browser's compositor, so following it from JavaScript would
    // always trail it by a frame and shimmer. On touch screens use a plain timed slide instead,
    // with a little hysteresis (hide after ~48px down, show after ~24px up).
    if (coarse.current === null) coarse.current = window.matchMedia("(pointer: coarse)").matches;
    if (coarse.current) {
      if (keepVisible) {
        dirAccum.current = 0;
        if (barOffset.current !== 0) {
          barOffset.current = 0;
          applyBar(0, travel, true);
        }
        return;
      }
      if (delta === 0) return;
      dirAccum.current = Math.sign(delta) === Math.sign(dirAccum.current) ? dirAccum.current + delta : delta;
      if (dirAccum.current > 48 && barOffset.current === 0) {
        barOffset.current = travel;
        applyBar(travel, travel, true);
      } else if (dirAccum.current < -24 && barOffset.current !== 0) {
        barOffset.current = 0;
        applyBar(0, travel, true);
      }
      return;
    }

    if (keepVisible) {
      window.clearTimeout(settleTimer.current);
      if (barOffset.current !== 0) {
        barOffset.current = 0;
        applyBar(0, travel, true);
      }
      return;
    }
    const next = Math.min(travel, Math.max(0, barOffset.current + delta));
    window.clearTimeout(settleTimer.current);
    if (next === barOffset.current && next === 0) return;
    barOffset.current = next;
    applyBar(next, travel, false);
    if (next > 0 && next < travel) {
      settleTimer.current = window.setTimeout(() => {
        const target = next > travel * 0.5 ? travel : 0;
        barOffset.current = target;
        applyBar(target, travel, true);
      }, 140);
    }
  });

  // Opening the pop-over always brings the bar back; clean up the timer on unmount.
  useEffect(() => {
    if (filtersOpen && barOffset.current !== 0) {
      barOffset.current = 0;
      applyBar(0, 1, true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersOpen]);
  useEffect(
    () => () => {
      window.clearTimeout(settleTimer.current);
    },
    [],
  );

  useEffect(() => {
    if (!filtersOpen) return;
    const onDown = (e: PointerEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) setFiltersOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFiltersOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [filtersOpen]);

  const results = useMemo(() => {
    if (!discoverHasSearched) return null;
    return filterCreators(creators, filters);
  }, [discoverHasSearched, creators, filters]);

  const sortedResults = useMemo(() => {
    if (!results) return null;
    const list = [...results];

    switch (sortBy) {
      case "value": {
        // High audience reach relative to starting collaboration price
        return list.sort((a, b) => {
          const priceA = a.startingPrice && a.startingPrice > 0 ? a.startingPrice : 1;
          const priceB = b.startingPrice && b.startingPrice > 0 ? b.startingPrice : 1;
          const valueA = (a.followers || 0) / priceA;
          const valueB = (b.followers || 0) / priceB;
          return valueB - valueA;
        });
      }
      case "followers-desc":
        return list.sort((a, b) => (b.followers || 0) - (a.followers || 0));
      case "followers-asc":
        return list.sort((a, b) => (a.followers || 0) - (b.followers || 0));
      case "price-asc":
        return list.sort((a, b) => (a.startingPrice || 0) - (b.startingPrice || 0));
      case "price-desc":
        return list.sort((a, b) => (b.startingPrice || 0) - (a.startingPrice || 0));
      case "turnaround-asc": {
        const getTurnaroundWeight = (t?: string) => {
          if (!t) return 99;
          const lower = t.toLowerCase();
          if (lower.includes("same day") || lower.includes("24 hour")) return 0;
          if (lower.includes("1–2 day") || lower.includes("1-2 day")) return 1;
          if (lower.includes("3–5 day") || lower.includes("3-5 day")) return 2;
          if (lower.includes("5–7 day") || lower.includes("5-7 day")) return 3;
          if (lower.includes("1–2 week") || lower.includes("1-2 week") || lower.includes("week") || lower.includes("7+")) return 4;
          return 5;
        };
        return list.sort((a, b) => getTurnaroundWeight(a.turnaround) - getTurnaroundWeight(b.turnaround));
      }
      case "newest": {
        return list.sort((a, b) => {
          const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return timeB - timeA;
        });
      }
      case "default":
      default: {
        return list.sort((a, b) => {
          if (a.featured && !b.featured) return -1;
          if (!a.featured && b.featured) return 1;
          if (filters.locality && filters.locality.trim()) {
            const query = filters.locality.trim().toLowerCase();
            const aLoc = (a.locality || "").toLowerCase().includes(query);
            const bLoc = (b.locality || "").toLowerCase().includes(query);
            if (aLoc && !bLoc) return -1;
            if (!aLoc && bLoc) return 1;
          }
          return (b.followers || 0) - (a.followers || 0);
        });
      }
    }
  }, [results, sortBy, filters.locality]);

  const hasActiveFilters =
    Boolean(filters.city) ||
    Boolean(filters.pincode) ||
    Boolean(filters.category) ||
    Boolean(filters.otherCategory) ||
    moreCount > 0;

  // Quick filters above the results: one definition, one place to change them.
  const isNano = filters.followerRange[1] <= 25000;
  const quickFilters: { label: string; icon: LucideIcon; active: boolean; toggle: () => void }[] = [
    {
      label: "Barter (free)",
      icon: Zap,
      active: filters.collabType === "Barter",
      toggle: () => setFilters((f) => ({ ...f, collabType: f.collabType === "Barter" ? "" : "Barter" })),
    },
    {
      label: "Female",
      icon: User,
      active: filters.gender === "Female",
      toggle: () => setFilters((f) => ({ ...f, gender: f.gender === "Female" ? "" : "Female" })),
    },
    {
      label: "Male",
      icon: User,
      active: filters.gender === "Male",
      toggle: () => setFilters((f) => ({ ...f, gender: f.gender === "Male" ? "" : "Male" })),
    },
    {
      label: "Visits venue",
      icon: MapPin,
      active: filters.travel === "Travels for collaborations",
      toggle: () =>
        setFilters((f) => ({
          ...f,
          travel: f.travel === "Travels for collaborations" ? "" : "Travels for collaborations",
        })),
    },
    {
      label: "≤ 2 days delivery",
      icon: Clock,
      active: Boolean(filters.fastTurnaround),
      toggle: () => setFilters((f) => ({ ...f, fastTurnaround: !f.fastTurnaround })),
    },
    {
      label: "Nano (< 25K)",
      icon: Users,
      active: isNano,
      toggle: () =>
        setFilters((f) => ({
          ...f,
          followerRange: f.followerRange[1] <= 25000 ? [500, 300000] : [500, 25000],
        })),
    },
  ];
  const quickActiveCount = quickFilters.filter((q) => q.active).length;

  const clearQuickFilters = () =>
    setFilters((f) => ({
      ...f,
      collabType: f.collabType === "Barter" ? "" : f.collabType,
      gender: "",
      travel: f.travel === "Travels for collaborations" ? "" : f.travel,
      fastTurnaround: false,
      followerRange: f.followerRange[1] <= 25000 ? [500, 300000] : f.followerRange,
    }));

  // Home-style browse chips: one tap runs the search.
  const browse = (next: { city?: string; category?: string }) => {
    setFilters({ ...EMPTY_FILTERS, city: next.city ?? "", category: next.category ?? "" });
    search();
  };

  const followerBadge =
    filters.followerRange[0] === 500 && filters.followerRange[1] >= 300000
      ? "Any size"
      : filters.followerRange[1] >= 300000
        ? `${formatFollowers(filters.followerRange[0])} – 300K+`
        : `${formatFollowers(filters.followerRange[0])} – ${formatFollowers(filters.followerRange[1])}`;

  const budgetBadge = isBarter
    ? "Not applicable"
    : filters.budgetRange[0] === 0 && filters.budgetRange[1] >= 100000
      ? "Any budget"
      : filters.budgetRange[1] >= 100000
        ? `${formatPrice(filters.budgetRange[0])} – ₹1,00,000+`
        : `${formatPrice(filters.budgetRange[0])} – ${formatPrice(filters.budgetRange[1])}`;

  return (
    <div>
      {view !== "wide" ? (
        <div className="sm:hidden">
          <MobileDiscover
            filters={filters}
            setFilters={setFilters}
            onSearch={search}
            onResetAll={resetDiscoverFilters}
            results={sortedResults}
            sortBy={sortBy}
            setSortBy={(value) => setSortBy(value as SortOptionValue)}
            sortOptions={SORT_OPTIONS}
            quickFilters={quickFilters}
            quickActiveCount={quickActiveCount}
            onClearQuick={clearQuickFilters}
            moreCount={moreCount}
            hasActiveFilters={hasActiveFilters}
            isBarter={isBarter}
            followerBadge={followerBadge}
            budgetBadge={budgetBadge}
            toggleContentType={toggleContentType}
            browse={browse}
            popularCities={POPULAR_CITIES}
            popularCategories={POPULAR_CATEGORIES}
            categoryIcons={CATEGORY_ICONS}
            quickOpen={filtersOpen}
            setQuickOpen={setFiltersOpen}
            barRef={barRef}
            resultsRef={resultsRef}
          />
        </div>
      ) : null}

      {view !== "phone" ? (
        <div className="hidden sm:block">
      {/* 1. HERO: the home hero's twin, with the same search bar */}
      <HeroStage
        floaters={HERO_FLOATERS}
        // Before the first search the filters must stay fully visible while you scroll through them;
        // once there are results, the hero can fade away as you scroll down to the creators.
        fadeOnScroll={sortedResults !== null}
        className="-mt-[4.75rem] flex min-h-svh flex-col justify-center bg-gradient-to-b from-secondary to-background pt-[4.75rem] pb-16"
      >
        <div className="page-container py-10 text-center md:py-14">
          <h1 className="mx-auto max-w-[18ch] font-display text-4xl leading-[1.02] font-semibold md:text-6xl xl:text-7xl">
            <SplitWords text="Find creators near you." delay={80} step={70} />
          </h1>
          <p
            className="animate-fade-up mx-auto mt-5 max-w-[44ch] text-lg text-muted-foreground md:mt-6 md:text-xl"
            style={{ animationDelay: "450ms" }}
          >
            Search by city, pincode, niche, budget, etc.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              search();
            }}
            className="animate-fade-up relative z-30 mx-auto mt-9 flex max-w-5xl flex-col gap-1 rounded-[2rem] bg-card p-2 text-left shadow-card ring-1 ring-border transition-shadow duration-300 focus-within:shadow-pop sm:flex-row sm:items-center sm:rounded-full md:mt-10"
            style={{ animationDelay: "600ms" }}
            aria-label="Search creators"
          >
            <div className="min-w-0 flex-1">
              <DropdownSelect
                variant="pill"
                label="City"
                value={filters.city}
                onChange={(val) => setFilters({ ...filters, city: val })}
                placeholder="Any city"
                options={[{ label: "Any city", value: "" }, ...CITIES.map((c) => ({ label: c, value: c }))]}
                searchable
                searchPlaceholder="Search city"
              />
            </div>
            <span aria-hidden="true" className="mx-5 h-px bg-border sm:mx-0 sm:h-8 sm:w-px" />
            <label className="group flex min-h-14 min-w-0 flex-1 cursor-text flex-col justify-center rounded-full px-6 py-2.5">
              <span className="text-xs font-semibold text-foreground transition-colors group-focus-within:text-saffrondeep">
                Pincode
              </span>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="postal-code"
                maxLength={6}
                value={filters.pincode}
                onChange={(e) =>
                  setFilters({ ...filters, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })
                }
                placeholder="Any pincode"
                aria-label="Pincode"
                className="w-full min-w-0 bg-transparent text-base font-medium text-foreground tabular-nums outline-none placeholder:font-normal placeholder:text-muted-foreground"
              />
            </label>
            <span aria-hidden="true" className="mx-5 h-px bg-border sm:mx-0 sm:h-8 sm:w-px" />
            <div className="min-w-0 flex-1">
              <DropdownSelect
                variant="pill"
                label="Category"
                value={filters.category}
                onChange={(val) =>
                  setFilters({
                    ...filters,
                    category: val,
                    otherCategory: val === "Other" ? (filters.otherCategory ?? "") : "",
                  })
                }
                placeholder="Any category"
                options={[
                  { label: "Any category", value: "" },
                  ...CATEGORIES.map((cat) => ({
                    label: cat === "Other" ? "Other (custom)" : cat,
                    value: cat,
                  })),
                ]}
              />
            </div>
            <button
              type="submit"
              className="press inline-flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-8 text-base font-semibold text-primary-foreground hover:bg-saffronhover sm:w-auto sm:shrink-0"
            >
              <Search className="size-4" />
              Search creators
            </button>
          </form>

          {/* Custom niche, when "Other" is picked */}
          {filters.category === "Other" && (
            <div className="animate-in fade-in slide-in-from-top-2 relative z-20 mx-auto mt-3 max-w-md duration-300">
              <TextInput
                aria-label="Custom category"
                placeholder="Type a niche, e.g. pottery, AI tools, pet care"
                value={filters.otherCategory ?? ""}
                onChange={(e) => setFilters({ ...filters, otherCategory: e.target.value })}
                className="min-h-12 rounded-full px-6 text-center shadow-card"
                autoFocus
              />
            </div>
          )}

          <div
            className="animate-fade-up mt-6 flex flex-wrap items-center justify-center gap-3 text-sm"
            style={{ animationDelay: "750ms" }}
          >
            <button
              type="button"
              onClick={() => setMoreOpen((o) => !o)}
              aria-expanded={moreOpen}
              className="press inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-card px-5 font-semibold text-foreground shadow-card ring-1 ring-border hover:ring-foreground/25"
            >
              <SlidersHorizontal className="size-4 text-muted-foreground" />
              {moreOpen ? "Fewer filters" : "Budget, followers, format & more"}
              {moreCount > 0 ? (
                <span className="rounded-full bg-foreground px-2 py-0.5 text-xs font-bold text-background">
                  {moreCount}
                </span>
              ) : null}
              <ChevronDown
                className={cn("size-4 text-muted-foreground transition-transform duration-300", moreOpen && "rotate-180")}
              />
            </button>
            {(sortedResults !== null || hasActiveFilters) && (
              <button
                type="button"
                onClick={resetDiscoverFilters}
                className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <RotateCcw className="size-3.5" />
                Clear all
              </button>
            )}
          </div>

          {/* More filters: a calm zone (no spotlight or parallax while the cursor is in here) */}
          {moreOpen && (
            <div
              data-no-hover
              className="animate-in fade-in slide-in-from-top-2 relative z-20 mx-auto mt-5 max-w-5xl rounded-[2rem] bg-card p-5 text-left shadow-card ring-1 ring-border duration-300 sm:p-8"
            >
              <div className="space-y-8">
                {/* Collaboration type */}
                <div>
                  <Label>Collaboration type</Label>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {[{ label: "Any type", value: "" }, ...COLLAB_TYPES.map((c) => ({ label: formatCollabType(c), value: c as string }))].map(
                      (item) => (
                        <Chip
                          key={item.value || "any"}
                          label={item.label}
                          selected={filters.collabType === item.value}
                          onClick={() => setFilters({ ...filters, collabType: item.value })}
                        />
                      ),
                    )}
                  </div>
                </div>

                {/* Follower size and budget */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <RangeCard title="Follower size" badge={followerBadge}>
                    <div className="px-1 pt-2 pb-1">
                      <Slider
                        value={filters.followerRange}
                        onValueChange={(val) =>
                          setFilters({ ...filters, followerRange: [val[0] ?? 500, val[1] ?? 300000] })
                        }
                        min={500}
                        max={300000}
                        step={2500}
                        minStepsBetweenThumbs={1}
                      />
                      <div className="mt-2 flex justify-between text-xs font-medium text-muted-foreground">
                        <span>500</span>
                        <span>50K</span>
                        <span>100K</span>
                        <span>150K</span>
                        <span>200K</span>
                        <span>300K+</span>
                      </div>
                    </div>
                  </RangeCard>

                  <RangeCard
                    title="Budget"
                    badge={budgetBadge}
                    disabled={isBarter}
                    note={isBarter ? "Barter has no budget" : undefined}
                  >
                    <div className="px-1 pt-2 pb-1">
                      <Slider
                        disabled={isBarter}
                        value={filters.budgetRange}
                        onValueChange={(val) =>
                          setFilters({ ...filters, budgetRange: [val[0] ?? 0, val[1] ?? 100000] })
                        }
                        min={0}
                        max={100000}
                        step={1000}
                        minStepsBetweenThumbs={1}
                      />
                      <div className="mt-2 flex justify-between text-xs font-medium text-muted-foreground">
                        <span>₹0</span>
                        <span>₹25K</span>
                        <span>₹50K</span>
                        <span>₹75K</span>
                        <span>₹1,00,000+</span>
                      </div>
                    </div>
                  </RangeCard>
                </div>

                {/* Content formats */}
                <div>
                  <Label>Content format (pick one or more)</Label>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {CONTENT_TYPES.map((c) => (
                      <Chip
                        key={c}
                        label={c}
                        selected={filters.contentTypes.includes(c)}
                        onClick={() => toggleContentType(c)}
                      />
                    ))}
                  </div>
                </div>

                {/* Area, gender, language, travel, products */}
                <div className="grid grid-cols-1 gap-4 border-t border-border pt-8 sm:grid-cols-2 lg:grid-cols-3">
                  <Field label="Area / locality">
                    <TextInput
                      placeholder="e.g. Thane West, Bandra, Indiranagar"
                      value={filters.locality}
                      onChange={(e) => setFilters({ ...filters, locality: e.target.value })}
                      className="rounded-full px-5"
                    />
                  </Field>
                  <Field label="Creator gender">
                    <DropdownSelect
                      value={filters.gender || ""}
                      onChange={(val) => setFilters({ ...filters, gender: val })}
                      placeholder="Any gender"
                      options={["Female", "Male", "Non-binary / Other"]}
                      className="rounded-full px-5"
                    />
                  </Field>
                  <Field label="Language">
                    <DropdownSelect
                      value={filters.language}
                      onChange={(val) => setFilters({ ...filters, language: val })}
                      placeholder="Any language"
                      searchPlaceholder="Search language"
                      options={LANGUAGES}
                      className="rounded-full px-5"
                    />
                  </Field>
                  <Field label="Travel preference">
                    <DropdownSelect
                      value={filters.travel}
                      onChange={(val) => setFilters({ ...filters, travel: val })}
                      placeholder="Any travel preference"
                      options={["Travels for collaborations", "Does not travel"]}
                      className="rounded-full px-5"
                    />
                  </Field>
                  <Field label="Product collaborations">
                    <DropdownSelect
                      value={filters.products}
                      onChange={(val) => setFilters({ ...filters, products: val })}
                      placeholder="Any product policy"
                      options={["Accepts products", "Doesn't accept products", "Depends"]}
                      className="rounded-full px-5"
                    />
                  </Field>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  <Magnetic>
                    <button
                      type="button"
                      onClick={search}
                      className="press inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full bg-primary px-8 text-base font-semibold text-primary-foreground hover:bg-saffronhover"
                    >
                      <Search className="size-4" />
                      Show creators
                    </button>
                  </Magnetic>
                </div>
              </div>
            </div>
          )}
        </div>
      </HeroStage>

      {/* 2. RESULTS, or the home page's browse chips before the first search */}
      {/* Full-width wrapper so the drifting chips are only cut at the screen edge (like the home page) */}
      <div className={sortedResults === null ? "overflow-x-clip" : undefined}>
      <div ref={resultsRef} className="page-container scroll-mt-24 pb-24 md:pb-40">
        {sortedResults === null ? (
          <BrowseSection
            onCategory={(c) => browse({ category: c })}
            onCity={(c) => browse({ city: c })}
          />
        ) : (
          <div className="space-y-6 pt-2">
            {/* Slim sticky bar. Quick filters live in a pop-over; the bar hides while you scroll down. */}
            <div
              ref={barRef}
              className="sticky top-[96px] z-20 will-change-transform"
            >
              <div className="flex items-center justify-between gap-2 rounded-full bg-card/95 py-1.5 pr-1.5 pl-1.5 shadow-card ring-1 ring-border sm:gap-3">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="inline-flex shrink-0 items-center gap-2.5 py-1.5 pr-1 pl-4 text-sm text-muted-foreground">
                    <span className="relative flex size-2.5" aria-hidden="true">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-teal/50" />
                      <span className="relative inline-flex size-2.5 rounded-full bg-teal" />
                    </span>
                    <span className="whitespace-nowrap">
                      <span className="font-semibold text-foreground">
                        <CountUp value={sortedResults.length} />
                      </span>{" "}
                      {sortedResults.length === 1 ? "creator" : "creators"}
                      <span className="hidden sm:inline"> found</span>
                    </span>
                  </span>
                  {/* What the search was for (wide screens only, keeps the bar slim) */}
                  <div className="hidden min-w-0 items-center gap-1.5 overflow-hidden lg:flex">
                    {filters.city && (
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-sm font-medium text-foreground">
                        <MapPin className="size-3.5 text-muted-foreground" />
                        {filters.city}
                      </span>
                    )}
                    {filters.category && (
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-sm font-medium text-foreground">
                        <Sparkles className="size-3.5 text-muted-foreground" />
                        {filters.category === "Other" && filters.otherCategory
                          ? filters.otherCategory
                          : filters.category}
                      </span>
                    )}
                    {filters.pincode && (
                      <span className="inline-flex shrink-0 items-center rounded-full bg-secondary px-3 py-1.5 text-sm font-medium text-foreground tabular-nums">
                        PIN {filters.pincode}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setFiltersOpen((o) => !o)}
                    aria-expanded={filtersOpen}
                    aria-label="Quick filters"
                    className={cn(
                      "press inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full px-3.5 text-sm font-semibold text-foreground transition-colors sm:px-4",
                      filtersOpen ? "bg-secondary" : "hover:bg-secondary",
                    )}
                  >
                    <SlidersHorizontal className="size-4" />
                    <span className="hidden sm:inline">Filters</span>
                    {quickActiveCount > 0 && (
                      <span className="grid size-5 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                        {quickActiveCount}
                      </span>
                    )}
                  </button>
                  <span className="h-5 w-px bg-border" aria-hidden="true" />
                  <div className="w-36 sm:w-48">
                    <DropdownSelect
                      value={sortBy}
                      onChange={(val) => setSortBy(val as SortOptionValue)}
                      options={SORT_OPTIONS}
                      searchable={false}
                      className="min-h-10 rounded-full bg-transparent px-4 py-2 text-sm font-semibold ring-0 hover:bg-secondary hover:ring-0 focus:ring-0 focus-visible:ring-2"
                    />
                  </div>
                </div>
              </div>

              {filtersOpen && (
                <div className="animate-in fade-in slide-in-from-top-2 absolute inset-x-0 top-full z-30 mt-2 rounded-3xl bg-card p-4 shadow-pop ring-1 ring-border duration-200 sm:left-auto sm:w-[26rem] sm:p-5">
                  <div className="flex items-center justify-between">
                    <p className="font-display text-lg font-semibold">Quick filters</p>
                    {quickActiveCount > 0 && (
                      <button
                        type="button"
                        onClick={clearQuickFilters}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                      >
                        <RotateCcw className="size-3.5" />
                        Reset
                      </button>
                    )}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {quickFilters.map((q) => (
                      <QuickChip key={q.label} icon={q.icon} label={q.label} active={q.active} onClick={q.toggle} />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setFiltersOpen(false)}
                    className="press mt-4 inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-full bg-foreground px-6 text-sm font-semibold text-background"
                  >
                    Show {sortedResults.length} {sortedResults.length === 1 ? "creator" : "creators"}
                  </button>
                </div>
              )}
            </div>

            {sortedResults.length === 0 ? (
              <Reveal y={16}>
                <div className="mx-auto max-w-xl rounded-[2rem] bg-card p-10 text-center shadow-card ring-1 ring-border">
                  <h2 className="font-display text-2xl font-semibold md:text-3xl">
                    No creators match yet<span className="text-primary">.</span>
                  </h2>
                  <p className="mt-3 text-base text-muted-foreground">
                    Try clearing the quick filters or widening the follower and budget ranges.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    {(filters.collabType === "Barter" ||
                      filters.gender ||
                      filters.fastTurnaround ||
                      filters.travel ||
                      filters.followerRange[1] < 300000) && (
                      <button
                        type="button"
                        onClick={() =>
                          setFilters((f) => ({
                            ...f,
                            collabType: f.collabType === "Barter" ? "" : f.collabType,
                            gender: "",
                            travel: f.travel === "Travels for collaborations" ? "" : f.travel,
                            fastTurnaround: false,
                            followerRange: [500, 300000],
                          }))
                        }
                        className="press inline-flex min-h-12 cursor-pointer items-center rounded-full bg-primary px-7 text-base font-semibold text-primary-foreground hover:bg-saffronhover"
                      >
                        Clear quick filters
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={resetDiscoverFilters}
                      className="press inline-flex min-h-12 cursor-pointer items-center rounded-full px-7 text-base font-semibold text-foreground ring-2 ring-foreground hover:bg-foreground hover:text-background"
                    >
                      Reset all filters
                    </button>
                  </div>
                </div>
              </Reveal>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {sortedResults.map((c, i) => (
                  <CreatorCard key={c.id} creator={c} index={i} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      </div>
        </div>
      ) : null}
    </div>
  );
}

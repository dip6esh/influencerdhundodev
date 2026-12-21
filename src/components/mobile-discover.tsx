import { useEffect, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from "react";
import { Link } from "@tanstack/react-router";
import {
  ChevronRight,
  Eye,
  Hash,
  LayoutGrid,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import { Chip, DropdownSelect, Field, Label, TextInput } from "@/components/ui-kit";
import { Slider } from "@/components/ui/slider";
import { initialsOf, toneOf } from "@/components/creator-card";
import { DISPLAY, HEADING, Rail, Row, SectionHead } from "@/components/mobile-kit";
import {
  CATEGORIES,
  CITIES,
  COLLAB_TYPES,
  CONTENT_TYPES,
  LANGUAGES,
  formatCollabType,
  formatFollowers,
  formatPrice,
  getCreatorProfileSlug,
  type Creator,
  type Filters,
} from "@/lib/directory-data";
import { cn } from "@/lib/utils";

/*
 * Phone Discover (below the sm breakpoint), in the same app-style language as the phone home:
 * a saffron brand box holding the headline and ONE search card, a bottom sheet for the long list of
 * extra filters, swipeable browse chips, a slim results bar that stays under the top bar, and small
 * stacked creator cards. All state and logic stay in the Discover page; this file only draws it.
 * The desktop page is untouched.
 */

export type QuickFilter = { label: string; icon: LucideIcon; active: boolean; toggle: () => void };

type Props = {
  filters: Filters;
  setFilters: Dispatch<SetStateAction<Filters>>;
  onSearch: () => void;
  onResetAll: () => void;
  /** Search has run: the creators to show. `null` before the first search. */
  results: Creator[] | null;
  sortBy: string;
  setSortBy: (value: string) => void;
  sortOptions: { label: string; value: string }[];
  quickFilters: QuickFilter[];
  quickActiveCount: number;
  onClearQuick: () => void;
  moreCount: number;
  hasActiveFilters: boolean;
  isBarter: boolean;
  followerBadge: string;
  budgetBadge: string;
  toggleContentType: (type: string) => void;
  browse: (next: { city?: string; category?: string }) => void;
  popularCities: string[];
  popularCategories: string[];
  categoryIcons: Record<string, LucideIcon>;
  quickOpen: boolean;
  setQuickOpen: (open: boolean) => void;
  barRef: RefObject<HTMLDivElement | null>;
  resultsRef: RefObject<HTMLDivElement | null>;
};

/** A bottom sheet. It lives above the tab bar, locks the page behind it, and closes on Esc or a tap outside. */
function Sheet({
  open,
  onClose,
  title,
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  footer: ReactNode;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 sm:hidden">
      <div onClick={onClose} aria-hidden="true" className="animate-in fade-in absolute inset-0 bg-black/60 duration-300" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="animate-in slide-in-from-bottom absolute inset-x-0 bottom-0 flex max-h-[90svh] flex-col rounded-t-[2rem] bg-background shadow-pop duration-300"
      >
        <div className="flex items-center justify-between gap-3 px-5 pt-6 pb-4">
          <h2 className={HEADING}>{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-secondary transition-transform active:scale-90"
          >
            <X className="size-5" />
          </button>
        </div>
        <div data-lenis-prevent className="flex-1 overflow-y-auto overscroll-contain px-5 pb-8">
          {children}
        </div>
        <div className="flex gap-3 border-t border-border bg-background px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {footer}
        </div>
      </div>
    </div>
  );
}

/** A slider with its title and a live value badge. */
function RangeBox({
  title,
  badge,
  disabled,
  note,
  children,
}: {
  title: string;
  badge: string;
  disabled?: boolean;
  note?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className={cn("rounded-3xl bg-secondary/70 p-5 transition-opacity duration-200", disabled && "opacity-55")}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Label>{title}</Label>
          {note ? (
            <span className="rounded-full bg-card px-2.5 py-0.5 text-xs font-semibold text-muted-foreground ring-1 ring-border">
              {note}
            </span>
          ) : null}
        </div>
        <span className="rounded-full bg-card px-3.5 py-1 text-sm font-semibold ring-1 ring-border">{badge}</span>
      </div>
      {children}
    </div>
  );
}

/** One creator, as a compact app card. The whole card is the link. */
function MobileCreatorCard({ creator }: { creator: Creator }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const place = [creator.locality, creator.city].filter(Boolean).join(", ");
  const tags = [...creator.categories, ...creator.contentTypes];
  const shown = tags.slice(0, 2);
  const extra = tags.length - shown.length;
  const isBarter = creator.collabType === "Barter";
  const priceLabel = isBarter ? "Collaboration" : creator.collabType === "Both" ? "Paid & Barter, from" : "Starting at";
  const showPhoto = Boolean(creator.photo) && !photoFailed;

  return (
    <Link
      to="/creators/$creatorId"
      params={{ creatorId: getCreatorProfileSlug(creator) }}
      aria-label={`View ${creator.name}`}
      className="block rounded-[2rem] bg-card p-5 shadow-card ring-1 ring-border transition-transform active:scale-[0.985]"
    >
      <div className="flex items-center gap-3.5">
        <span className="relative size-14 shrink-0 overflow-hidden rounded-full bg-secondary ring-1 ring-border">
          {showPhoto ? (
            <img
              src={creator.photo}
              alt={creator.name}
              loading="lazy"
              width={112}
              height={112}
              onError={() => setPhotoFailed(true)}
              className="size-full object-cover"
            />
          ) : (
            <span
              aria-hidden="true"
              className={`flex size-full items-center justify-center font-display text-lg font-semibold text-background/90 ${toneOf(creator.name)}`}
            >
              {initialsOf(creator.name) || <User className="size-6" />}
            </span>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-xl leading-tight font-semibold break-words">{creator.name}</h3>
          {place ? (
            <p className="mt-1 flex items-start gap-1.5 text-sm text-muted-foreground">
              <MapPin className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words">
                {place}
                {creator.pincode ? <span className="font-medium whitespace-nowrap text-foreground"> - {creator.pincode}</span> : null}
              </span>
            </p>
          ) : null}
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-4 border-y border-border py-4">
        <div className="min-w-0">
          <dt className="text-xs font-medium text-muted-foreground">Followers</dt>
          <dd className="mt-1 font-display text-xl font-semibold">{formatFollowers(creator.followers)}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs font-medium text-muted-foreground">Delivery</dt>
          <dd className="mt-1 truncate font-display text-xl font-semibold">{creator.turnaround || "Ask creator"}</dd>
        </div>
      </dl>

      {shown.length > 0 ? (
        <div className="mt-4 flex h-7 flex-nowrap items-center gap-2 overflow-hidden">
          {shown.map((t) => (
            <span
              key={t}
              className="min-w-0 truncate rounded-md bg-secondary px-3 py-1 text-xs font-semibold text-foreground/80"
            >
              {t}
            </span>
          ))}
          {extra > 0 ? (
            <span className="shrink-0 rounded-md bg-secondary px-3 py-1 text-xs font-semibold text-foreground/60">
              +{extra}
            </span>
          ) : null}
        </div>
      ) : null}

      <div className="mt-5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{priceLabel}</p>
          <p className="mt-1 truncate font-display text-3xl leading-none font-semibold">
            {isBarter ? "Barter" : formatPrice(creator.startingPrice)}
          </p>
        </div>
        <span
          aria-hidden="true"
          className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-foreground text-background"
        >
          <Eye className="size-5" />
        </span>
      </div>
    </Link>
  );
}

export function MobileDiscover({
  filters,
  setFilters,
  onSearch,
  onResetAll,
  results,
  sortBy,
  setSortBy,
  sortOptions,
  quickFilters,
  quickActiveCount,
  onClearQuick,
  moreCount,
  hasActiveFilters,
  isBarter,
  followerBadge,
  budgetBadge,
  toggleContentType,
  browse,
  popularCities,
  popularCategories,
  categoryIcons,
  quickOpen,
  setQuickOpen,
  barRef,
  resultsRef,
}: Props) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const closeSheet = () => setSheetOpen(false);
  const categoryLabel =
    filters.category === "Other" && filters.otherCategory ? filters.otherCategory : filters.category;
  const hasQuickActive =
    filters.collabType === "Barter" ||
    Boolean(filters.gender) ||
    Boolean(filters.fastTurnaround) ||
    Boolean(filters.travel) ||
    filters.followerRange[1] < 300000;

  return (
    <div className="pb-16 text-foreground">
      {/* ── Hero + search ─────────────────────────────────────────── */}
      <section className="px-4 pt-1">
        <div className="relative rounded-[2.25rem] bg-gradient-to-br from-saffron via-saffronhover to-[color-mix(in_oklab,var(--saffron)_62%,black)] px-4 pt-10 pb-4 shadow-pop">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2.25rem]">
            <div className="absolute -top-24 -left-20 size-64 rounded-full bg-white/20 blur-3xl" />
            <div className="absolute -right-24 bottom-10 size-64 rounded-full bg-black/15 blur-3xl" />
          </div>

          <div className="relative px-2">
            <h1 className={cn(DISPLAY, "text-white")}>
              <span className="block">Find creators </span>
              <span className="block">near you.</span>
            </h1>
            <p className="mt-5 text-base leading-snug font-medium text-white/90">
              Search by city, pincode, niche, budget, etc.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearch();
            }}
            aria-label="Search creators"
            className="relative z-20 mt-8 rounded-3xl bg-card p-3.5 shadow-card"
          >
            <div className="divide-y divide-border">
              <Row icon={MapPin}>
                <DropdownSelect
                  variant="pill"
                  value={filters.city}
                  onChange={(val) => setFilters({ ...filters, city: val })}
                  placeholder="City"
                  clearLabel="Any city"
                  className="min-h-[3.75rem] rounded-none px-0"
                  rootClassName="static"
                  menuClassName="min-w-0"
                  options={[{ label: "Any city", value: "" }, ...CITIES.map((c) => ({ label: c, value: c }))]}
                  searchable
                  searchPlaceholder="Search city"
                />
              </Row>
              <Row icon={LayoutGrid}>
                <DropdownSelect
                  variant="pill"
                  value={filters.category}
                  onChange={(val) =>
                    setFilters({
                      ...filters,
                      category: val,
                      otherCategory: val === "Other" ? (filters.otherCategory ?? "") : "",
                    })
                  }
                  placeholder="Category"
                  clearLabel="Any category"
                  className="min-h-[3.75rem] rounded-none px-0"
                  rootClassName="static"
                  menuClassName="min-w-0"
                  options={[
                    { label: "Any category", value: "" },
                    ...CATEGORIES.map((cat) => ({ label: cat === "Other" ? "Other (custom)" : cat, value: cat })),
                  ]}
                />
              </Row>
              {filters.category === "Other" ? (
                <Row icon={Sparkles}>
                  <label className="flex min-h-[3.75rem] cursor-text items-center">
                    <input
                      type="text"
                      value={filters.otherCategory ?? ""}
                      onChange={(e) => setFilters({ ...filters, otherCategory: e.target.value })}
                      placeholder="Type a niche, e.g. pottery"
                      aria-label="Custom category"
                      className="w-full min-w-0 bg-transparent text-base font-medium outline-none placeholder:font-normal placeholder:text-muted-foreground"
                    />
                  </label>
                </Row>
              ) : null}
              <Row icon={Hash}>
                <label className="flex min-h-[3.75rem] cursor-text items-center">
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={6}
                    value={filters.pincode}
                    onChange={(e) => setFilters({ ...filters, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })}
                    placeholder="Pincode"
                    aria-label="Pincode"
                    className="w-full min-w-0 bg-transparent text-base font-medium tabular-nums outline-none placeholder:font-normal placeholder:text-muted-foreground"
                  />
                </label>
              </Row>
              <button
                type="button"
                onClick={() => setSheetOpen(true)}
                className="relative flex min-h-[3.75rem] w-full cursor-pointer items-center gap-3 px-2 text-left"
              >
                <SlidersHorizontal className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-base font-medium">Budget, followers, format & more</span>
                {moreCount > 0 ? (
                  <span className="rounded-full bg-foreground px-2 py-0.5 text-xs font-bold text-background">{moreCount}</span>
                ) : null}
                <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            </div>

            <button
              type="submit"
              className="mt-3 flex h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-primary-foreground transition-transform active:scale-[0.97]"
            >
              <Search className="size-5" />
              Search creators
            </button>
            {results !== null || hasActiveFilters ? (
              <button
                type="button"
                onClick={onResetAll}
                className="mt-1 flex min-h-12 w-full cursor-pointer items-center justify-center gap-1.5 text-sm font-medium text-muted-foreground"
              >
                <RotateCcw className="size-3.5" />
                Clear all
              </button>
            ) : null}
          </form>
        </div>
      </section>

      {/* ── Browse (before the first search) or the results ──────── */}
      <div ref={resultsRef} className="scroll-mt-24 px-5 pt-20">
        {results === null ? (
          <div className="space-y-16">
            <section>
              <SectionHead title="Browse by category" />
              <Rail>
                {popularCategories.map((c) => {
                  const Icon = categoryIcons[c] ?? Sparkles;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => browse({ category: c })}
                      className="inline-flex h-11 shrink-0 cursor-pointer snap-start items-center gap-2 rounded-full bg-card px-5 text-sm font-semibold shadow-card ring-1 ring-border transition-colors active:bg-primary active:text-primary-foreground"
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      {c}
                    </button>
                  );
                })}
              </Rail>
            </section>
            <section>
              <SectionHead title="Or by city" />
              <Rail>
                {popularCities.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => browse({ city: c })}
                    className="inline-flex h-11 shrink-0 cursor-pointer snap-start items-center gap-2 rounded-full bg-card px-5 text-sm font-semibold shadow-card ring-1 ring-border transition-colors active:bg-primary active:text-primary-foreground"
                  >
                    <MapPin className="size-4" aria-hidden="true" />
                    {c}
                  </button>
                ))}
              </Rail>
            </section>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Slim bar: how many, the quick filters, and the sort. It slides away as you read down (see Discover). */}
            <div ref={barRef} className="sticky top-[76px] z-20 will-change-transform">
              <div className="flex items-center justify-between gap-2 rounded-full bg-card/95 py-1.5 pr-1.5 pl-4 shadow-card ring-1 ring-border">
                <span className="inline-flex shrink-0 items-center gap-2.5 text-sm whitespace-nowrap text-muted-foreground">
                  <span className="relative flex size-2.5" aria-hidden="true">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-teal/50" />
                    <span className="relative inline-flex size-2.5 rounded-full bg-teal" />
                  </span>
                  <span>
                    <span className="font-semibold text-foreground">{results.length}</span>{" "}
                    {results.length === 1 ? "creator" : "creators"}
                  </span>
                </span>
                <div className="flex min-w-0 shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setQuickOpen(!quickOpen)}
                    aria-expanded={quickOpen}
                    aria-label="Quick filters"
                    className={cn(
                      "inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-semibold transition-colors",
                      quickOpen ? "bg-secondary" : "active:bg-secondary",
                    )}
                  >
                    <SlidersHorizontal className="size-4" />
                    {quickActiveCount > 0 ? (
                      <span className="grid size-5 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                        {quickActiveCount}
                      </span>
                    ) : null}
                  </button>
                  <span className="h-5 w-px bg-border" aria-hidden="true" />
                  <div className="w-[8.25rem]">
                    <DropdownSelect
                      value={sortBy}
                      onChange={setSortBy}
                      options={sortOptions}
                      searchable={false}
                      menuClassName="right-0 left-auto w-60"
                      className="min-h-10 rounded-full bg-transparent px-3 py-2 text-sm font-semibold ring-0 hover:ring-0 focus:ring-0 focus-visible:ring-2"
                    />
                  </div>
                </div>
              </div>

              {quickOpen ? (
                <div className="animate-in fade-in slide-in-from-top-2 absolute inset-x-0 top-full z-30 mt-2 rounded-3xl bg-card p-4 shadow-pop ring-1 ring-border duration-200">
                  <div className="flex items-center justify-between">
                    <p className="font-display text-lg font-semibold">Quick filters</p>
                    {quickActiveCount > 0 ? (
                      <button
                        type="button"
                        onClick={onClearQuick}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-sm font-medium text-muted-foreground"
                      >
                        <RotateCcw className="size-3.5" />
                        Reset
                      </button>
                    ) : null}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {quickFilters.map(({ label, icon: Icon, active, toggle }) => (
                      <button
                        key={label}
                        type="button"
                        onClick={toggle}
                        aria-pressed={active}
                        className={cn(
                          "inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors",
                          active ? "bg-foreground font-semibold text-background" : "bg-card text-foreground/80 ring-1 ring-input",
                        )}
                      >
                        <Icon className="size-4" />
                        {label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuickOpen(false)}
                    className="mt-4 flex min-h-12 w-full cursor-pointer items-center justify-center rounded-full bg-foreground text-sm font-semibold text-background transition-transform active:scale-[0.97]"
                  >
                    Show {results.length} {results.length === 1 ? "creator" : "creators"}
                  </button>
                </div>
              ) : null}
            </div>

            {filters.city || filters.category || filters.pincode ? (
              <div className="flex flex-wrap gap-2 pb-1">
                {filters.city ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-sm font-medium">
                    <MapPin className="size-3.5 text-muted-foreground" />
                    {filters.city}
                  </span>
                ) : null}
                {filters.category ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-sm font-medium">
                    <Sparkles className="size-3.5 text-muted-foreground" />
                    {categoryLabel}
                  </span>
                ) : null}
                {filters.pincode ? (
                  <span className="inline-flex items-center rounded-full bg-secondary px-3 py-1.5 text-sm font-medium tabular-nums">
                    PIN {filters.pincode}
                  </span>
                ) : null}
              </div>
            ) : null}

            {results.length === 0 ? (
              <div className="rounded-[2rem] bg-card px-6 py-10 text-center shadow-card ring-1 ring-border">
                <h2 className={HEADING}>
                  No creators match yet<span className="text-primary">.</span>
                </h2>
                <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                  Try clearing the quick filters or widening the follower and budget ranges.
                </p>
                <div className="mt-8 flex flex-col gap-3">
                  {hasQuickActive ? (
                    <button
                      type="button"
                      onClick={onClearQuick}
                      className="flex min-h-14 w-full cursor-pointer items-center justify-center rounded-full bg-primary text-base font-semibold text-primary-foreground transition-transform active:scale-[0.97]"
                    >
                      Clear quick filters
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={onResetAll}
                    className="flex min-h-14 w-full cursor-pointer items-center justify-center rounded-full text-base font-semibold ring-2 ring-foreground transition-transform active:scale-[0.97]"
                  >
                    Reset all filters
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {results.map((c) => (
                  <MobileCreatorCard key={c.id} creator={c} />
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── More filters: a bottom sheet ──────────────────────────── */}
      <Sheet
        open={sheetOpen}
        onClose={closeSheet}
        title="More filters"
        footer={
          <>
            <button
              type="button"
              onClick={onResetAll}
              className="flex min-h-14 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 text-base font-semibold ring-2 ring-foreground transition-transform active:scale-[0.97]"
            >
              <RotateCcw className="size-4" />
              Clear
            </button>
            <button
              type="button"
              onClick={() => {
                closeSheet();
                onSearch();
              }}
              className="flex min-h-14 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-primary-foreground transition-transform active:scale-[0.97]"
            >
              <Search className="size-5" />
              Show creators
            </button>
          </>
        }
      >
        <div className="space-y-8">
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

          <RangeBox title="Follower size" badge={followerBadge}>
            <div className="px-1 pt-2 pb-1">
              <Slider
                value={filters.followerRange}
                onValueChange={(val) => setFilters({ ...filters, followerRange: [val[0] ?? 500, val[1] ?? 300000] })}
                min={500}
                max={300000}
                step={2500}
                minStepsBetweenThumbs={1}
              />
              <div className="mt-2 flex justify-between text-xs font-medium text-muted-foreground">
                <span>500</span>
                <span>100K</span>
                <span>200K</span>
                <span>300K+</span>
              </div>
            </div>
          </RangeBox>

          <RangeBox
            title="Budget"
            badge={budgetBadge}
            disabled={isBarter}
            note={isBarter ? "Barter has no budget" : undefined}
          >
            <div className="px-1 pt-2 pb-1">
              <Slider
                disabled={isBarter}
                value={filters.budgetRange}
                onValueChange={(val) => setFilters({ ...filters, budgetRange: [val[0] ?? 0, val[1] ?? 100000] })}
                min={0}
                max={100000}
                step={1000}
                minStepsBetweenThumbs={1}
              />
              <div className="mt-2 flex justify-between text-xs font-medium text-muted-foreground">
                <span>₹0</span>
                <span>₹50K</span>
                <span>₹1,00,000+</span>
              </div>
            </div>
          </RangeBox>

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

          <div className="space-y-4 border-t border-border pt-8">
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
        </div>
      </Sheet>
    </div>
  );
}

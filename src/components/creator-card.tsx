import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { Link } from "@tanstack/react-router";
import { prefersReducedMotion } from "@/components/motion";
import {
  calculateAge,
  formatFollowers,
  formatPrice,
  getCreatorProfileSlug,
  type Creator,
} from "@/lib/directory-data";
import { Eye, Mars, User, Venus } from "lucide-react";
import { CakeSolidIcon, PinSolidIcon, UserSolidIcon } from "@/components/icons";

// Each column leans a different way as its card rises in (the grid has at most three columns).
const ENTRY_TILT = [-5, 3, -3];

// No photo (or a photo that fails to load): a quiet dark tile with the creator's initials.
// Neutrals only, so the 60-30-10 colour rule holds. The tone varies a little per creator.
const FALLBACK_TONES = [
  "bg-foreground",
  "bg-[color-mix(in_oklab,var(--foreground)_80%,var(--background))]",
  "bg-[color-mix(in_oklab,var(--foreground)_64%,var(--background))]",
];

export function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "";
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

export function toneOf(name: string) {
  let sum = 0;
  for (const ch of name) sum += ch.charCodeAt(0);
  return FALLBACK_TONES[sum % FALLBACK_TONES.length];
}

/*
 * Design: the same language as the "Creator profile" example on the home page. A small round
 * avatar instead of a big photo, generous padding, quiet chips, hairline dividers, and one big
 * display price. Nothing competes for attention, so the grid stays clean and spacious.
 *
 * Motion, in three separate layers so nothing fights:
 *  - root   : never transformed. It is the hover area, so the card can
 *             lift and tilt without the cursor ever "losing" it (that was the jerk).
 *  - scroll : follows the scroll position both ways. Cards rise, straighten and fade in as they
 *             enter, and play the same thing backwards when you scroll back up. This is a CSS
 *             scroll-driven animation (see styles.css), so it runs off the main thread and cannot
 *             stutter or lag behind the page. Browsers without support just show the cards.
 *  - tilt   : 3D tilt and lift that follow the cursor (mouse only).
 *
 * Colour: 60-30-10. The card is white (60), black / soft greys carry the rest (30), and saffron
 * appears only on the arrow button, and only while the card is hovered (10).
 */

export function CreatorCard({ creator, index = 0 }: { creator: Creator; index?: number }) {
  const col = index % 3;
  const [photoFailed, setPhotoFailed] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const raf = useRef(0);

  // Tilt follows the cursor; it is set on the stable root, so the hover never flickers.
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
    const el = root.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty("--rx", `${((0.5 - py) * 9).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${((px - 0.5) * 11).toFixed(2)}deg`);
      el.style.setProperty("--lift", "-8px");
    });
  };
  const onLeave = () => {
    cancelAnimationFrame(raf.current);
    const el = root.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--lift", "0px");
  };

  const age = calculateAge(creator.birthDate);
  const place = [creator.locality, creator.city].filter(Boolean).join(", ");
  // Categories first, then content formats. Two tags at most, with the rest folded into "+n", so the
  // row is always one line tall and every card below it lines up.
  const tags = [...creator.categories, ...creator.contentTypes];
  const shownTags = tags.slice(0, 2);
  const hiddenTags = tags.slice(2);
  const extraTags = hiddenTags.length;

  const isBarter = creator.collabType === "Barter";
  const priceLabel = isBarter
    ? "Collaboration"
    : creator.collabType === "Both"
      ? "Paid & Barter, from"
      : "Starting at";

  // Plenty of creators skip the bio. Build a plain line from what they did fill in, so the card
  // never has a hole in it and never claims anything they did not say.
  const bio = (creator.about ?? "").trim();
  const topCats = creator.categories.slice(0, 2).join(" & ");
  const fallbackBio = `${topCats ? `${topCats} creator` : "Creator"} based in ${creator.city}.`;

  const showPhoto = Boolean(creator.photo) && !photoFailed;
  const initials = initialsOf(creator.name);

  return (
    <div
      ref={root}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="dcard-hit group relative h-full"
      style={{ "--rot": `${ENTRY_TILT[col]}deg`, "--lag": `${col * 5}%` } as CSSProperties}
    >
      {/* The whole card is one link. It lives on the root, which never moves, so the cursor shape and
          click target stay put while the card tilts, lifts and slides in underneath. */}
      <Link
        to="/creators/$creatorId"
        params={{ creatorId: getCreatorProfileSlug(creator) }}
        aria-label={`View ${creator.name}`}
        className="absolute inset-0 z-10 cursor-pointer rounded-3xl focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:outline-none"
      />
      <div className="dcard-scroll h-full">
        <div className="dcard-tilt h-full">
          <article className="relative flex h-full flex-col rounded-3xl bg-card p-6 shadow-card ring-1 ring-border transition-shadow duration-500 group-hover:shadow-pop sm:p-7">
            {/* Who: small round avatar, name, then place / age / gender with the same icons as the profile page */}
            <div className="flex items-center gap-4">
              <span className="relative size-16 shrink-0 overflow-hidden rounded-full bg-secondary ring-1 ring-border">
                {showPhoto ? (
                  <img
                    src={creator.photo}
                    alt={creator.name}
                    loading="lazy"
                    width={128}
                    height={128}
                    onError={() => setPhotoFailed(true)}
                    className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                  />
                ) : (
                  <span
                    className={`flex size-full items-center justify-center font-display text-xl font-semibold text-background/90 ${toneOf(creator.name)}`}
                    aria-hidden="true"
                  >
                    {initials || <User className="size-7" />}
                  </span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-xl leading-tight font-semibold break-words">
                  {creator.name}
                </h3>
                {(age !== null || creator.gender) && (
                  <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    {age !== null && (
                      <span className="inline-flex items-center gap-2">
                        <CakeSolidIcon className="size-4 shrink-0 text-foreground" />
                        {age} yrs
                      </span>
                    )}
                    {creator.gender && (
                      <span className="inline-flex min-w-0 items-center gap-2">
                        {creator.gender === "Female" ? (
                          <Venus className="size-4 shrink-0 text-foreground" strokeWidth={3} />
                        ) : creator.gender === "Male" ? (
                          <Mars className="size-4 shrink-0 text-foreground" strokeWidth={3} />
                        ) : (
                          <UserSolidIcon className="size-4 shrink-0 text-foreground" />
                        )}
                        <span className="truncate">{creator.gender}</span>
                      </span>
                    )}
                  </p>
                )}
              </div>
            </div>

            {/* Where: full card width so a long address wraps instead of being cut off. Room for two
                lines is always kept, so the cards in a row still line up. */}
            <p className="mt-5 flex min-h-[2.75rem] items-start gap-2.5 text-sm leading-relaxed text-muted-foreground">
              <PinSolidIcon className="mt-[0.2rem] size-4 shrink-0 text-foreground" />
              <span className="min-w-0 break-words">
                {place}
                {creator.pincode && (
                  <>
                    {place ? " - " : ""}
                    <span className="font-medium whitespace-nowrap text-foreground">{creator.pincode}</span>
                  </>
                )}
              </span>
            </p>

            {/* The two numbers a business compares first, right under who/where, framed by hairlines
                so the eye lands on them straight away */}
            <dl className="mt-5 grid grid-cols-2 gap-4 border-y border-border py-4">
              <div className="min-w-0">
                <dt className="text-xs font-medium text-muted-foreground">Followers</dt>
                <dd className="mt-1 font-display text-xl font-semibold text-foreground">
                  {formatFollowers(creator.followers)}
                </dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs font-medium text-muted-foreground">Delivery</dt>
                <dd className="mt-1 truncate font-display text-xl font-semibold text-foreground">
                  {creator.turnaround || "Ask creator"}
                </dd>
              </div>
            </dl>

            {/* One line only: long names shorten with "…" instead of wrapping to a second row */}
            <div className="mt-5 flex h-7 flex-nowrap items-center gap-2 overflow-hidden">
              {shownTags.map((t) => (
                <span
                  key={t}
                  title={t}
                  className="min-w-0 truncate rounded-md bg-secondary px-3 py-1 text-xs font-semibold text-foreground/80"
                >
                  {t}
                </span>
              ))}
              {extraTags > 0 && (
                <span
                  title={hiddenTags.join(", ")}
                  className="shrink-0 rounded-md bg-secondary px-3 py-1 text-xs font-semibold text-foreground/60"
                >
                  +{extraTags}
                </span>
              )}
            </div>

            <p
              className={`mt-4 line-clamp-2 min-h-[2.85rem] text-sm leading-relaxed ${
                bio ? "text-muted-foreground" : "text-muted-foreground/70"
              }`}
            >
              {bio || fallbackBio}
            </p>

            {/* Price + arrow */}
            <div className="mt-auto flex items-end justify-between gap-3 pt-6">
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">{priceLabel}</p>
                <p className="mt-1 truncate font-display text-3xl leading-none font-semibold">
                  {isBarter ? "Barter" : formatPrice(creator.startingPrice)}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-foreground text-background transition-colors duration-300 group-hover:bg-primary group-hover:text-primary-foreground"
              >
                <Eye className="size-5 transition-transform duration-300 group-hover:scale-110" />
              </span>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}

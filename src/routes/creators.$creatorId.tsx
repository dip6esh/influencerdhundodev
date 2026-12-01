import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { Button, Card, Field, Select, TextArea } from "@/components/ui-kit";
import { Magnetic, Reveal } from "@/components/motion";
import { initialsOf, toneOf } from "@/components/creator-card";
import { cn } from "@/lib/utils";
import {
  InstagramIcon,
  FacebookIcon,
  YouTubeIcon,
  CakeSolidIcon,
  PinSolidIcon,
  BriefcaseSolidIcon,
  GiftSolidIcon,
  PlaneSolidIcon,
  PhoneSolidIcon,
  WhatsAppSolidIcon,
  MailSolidIcon,
  EyeSolidIcon,
  LockSolidIcon,
  UserSolidIcon,
} from "@/components/icons";
import { useAppState } from "@/lib/app-state";
import { trackPageView, trackContactInquiry } from "@/lib/analytics-tracker";
import {
  REPORT_REASONS,
  calculateAge,
  formatCollabType,
  formatFollowers,
  formatInstagramHandle,
  formatPrice,
  getCreatorProfileSlug,
  getInstagramUrl,
  normalizeInstagramHandle,
  type Creator,
} from "@/lib/directory-data";

import { ArrowLeft, Mars, Venus } from "lucide-react";

export const Route = createFileRoute("/creators/$creatorId")({
  head: ({ params }) => ({
    meta: [
      { title: "Creator Profile — Influencer Dhundo" },
      {
        name: "description",
        content:
          "See a local creator's audience metrics, content categories, starting pricing, turnaround time, and direct collaboration preferences on Influencer Dhundo.",
      },
      { name: "robots", content: "index, follow, max-image-preview:large" },
      { property: "og:type", content: "profile" },
      { property: "og:image", content: "https://www.influencerdhundo.com/logo.png" },
      { property: "og:url", content: `https://www.influencerdhundo.com/creators/${params.creatorId}` },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: "https://www.influencerdhundo.com/logo.png" },
    ],
    links: [
      { rel: "canonical", href: `https://www.influencerdhundo.com/creators/${params.creatorId}` },
    ],
  }),
  validateSearch: (
    search: Record<string, unknown>,
  ): { preview?: boolean | undefined } => ({
    preview:
      search["preview"] === true || search["preview"] === "true"
        ? true
        : undefined,
  }),
  component: CreatorProfile,
});

function CreatorProfile() {
  const navigate = useNavigate();
  const { creatorId } = Route.useParams();
  const { preview } = Route.useSearch();
  const { creators, business, addReport, myCreatorId, subscriptions } = useAppState();
  const cleanParam = (creatorId || "").trim().toLowerCase();
  const cleanParamNorm = cleanParam.replace(/^-+|-+$/g, "");

  // Priority-based creator resolution:
  // 1. Direct ID match
  // 2. Active, non-draft profile matching slug / name / handle
  // 3. Any non-draft profile matching slug / name / handle
  // 4. Any profile matching slug / name / handle
  const creator = (() => {
    if (!cleanParam) return undefined;

    const directMatch = creators.find((c) => {
      const cId = (c.id || "").toLowerCase().trim();
      return cId === cleanParam || cId.replace(/^-+|-+$/g, "") === cleanParamNorm;
    });
    if (directMatch) return directMatch;

    const matchesParam = (c: typeof creators[number]) => {
      const cSlug = getCreatorProfileSlug(c).toLowerCase();
      const cDisplay = (c.displayName || "").toLowerCase().trim();
      const cName = (c.name || "").toLowerCase().trim();
      const cNameSlug = cName.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      const cDisplaySlug = cDisplay.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      const cHandle = normalizeInstagramHandle(c.instagram).toLowerCase();

      return (
        cSlug === cleanParam ||
        cSlug === cleanParamNorm ||
        cDisplay === cleanParam ||
        cName === cleanParam ||
        cNameSlug === cleanParam ||
        cNameSlug === cleanParamNorm ||
        cDisplaySlug === cleanParam ||
        cDisplaySlug === cleanParamNorm ||
        (cHandle && (cHandle === cleanParam || cHandle === cleanParamNorm))
      );
    };

    const activeMatch = creators.find(
      (c) => matchesParam(c) && c.status === "Active",
    );
    if (activeMatch) return activeMatch;

    const nonDraftMatch = creators.find(
      (c) => matchesParam(c) && c.status !== "Draft",
    );
    if (nonDraftMatch) return nonDraftMatch;

    return creators.find(matchesParam);
  })();

  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const [reported, setReported] = useState(false);

  useEffect(() => {
    if (creator && typeof window !== "undefined") {
      const creatorName = creator.displayName || creator.name;
      const categoriesText = (creator.categories || []).slice(0, 2).join(" & ");
      const cityText = creator.city ? ` in ${creator.city}` : "";
      document.title = `${creatorName}${categoriesText ? ` — ${categoriesText} Creator` : ""}${cityText} | Influencer Dhundo`;

      trackPageView(window.location.pathname + window.location.search, {
        creatorId: creator.id,
        creatorName: creatorName,
      });
    }
  }, [creator?.id, creator?.displayName, creator?.name, creator?.city]);

  const handleContactAction = (type: "phone" | "whatsapp" | "email" | "unlock_attempt") => {
    if (!creator) return;
    trackContactInquiry({
      creatorId: creator.id,
      creatorName: creator.displayName || creator.name,
      contactType: type,
      businessId: business?.id,
      businessName: business?.businessName || business?.name,
    });
  };

  if (!creator) {
    return (
      <div className="page-container py-16 text-center">
        <h1 className="text-2xl font-bold">Creator not found</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This profile may have been removed or is no longer visible.
        </p>
        <Link
          to="/discover"
          className="mt-5 inline-flex rounded-xl bg-foreground px-5 py-3 text-sm font-semibold text-background hover:bg-foreground/90 transition-colors"
        >
          Back to search
        </Link>
      </div>
    );
  }

  const isOwner = !!(myCreatorId && creator && myCreatorId === creator.id);

  // Check if creator has an active subscription in subscriptions table
  const hasActiveSub = (subscriptions || []).some((s) => {
    if (s.creatorId !== creator.id) return false;
    const sExp = s.expiresAt ? new Date(s.expiresAt).getTime() : 0;
    return s.isQueued || s.status === "queued" || sExp > Date.now();
  });

  const rawExpTime = creator.subscriptionExpiresAt
    ? new Date(creator.subscriptionExpiresAt).getTime()
    : 0;

  let expTime = rawExpTime;
  if (hasActiveSub) {
    const subExp = Math.max(
      0,
      ...(subscriptions || [])
        .filter((s) => s.creatorId === creator.id && s.expiresAt)
        .map((s) => new Date(s.expiresAt!).getTime()),
    );
    if (subExp > expTime) expTime = subExp;
  }

  const isExpired =
    creator.status === "Expired" ||
    creator.status === "Inactive" ||
    (creator.status === "Draft" && !preview) ||
    (!hasActiveSub && expTime > 0 && expTime <= Date.now());

  if (!preview && isExpired) {
    if (isOwner) {
      return (
        <div className="page-container py-16 text-center">
          <h1 className="text-2xl font-bold">Your Profile is Currently Inactive</h1>
          <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">
            Your subscription has expired or is inactive. Renew your plan to start appearing in searches again.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/creator/plans"
              className="inline-flex rounded-xl bg-foreground px-5 py-3 text-sm font-semibold text-background hover:bg-foreground/90 transition-colors"
            >
              Renew Subscription
            </Link>
            <Link
              to="/creator/dashboard"
              className="inline-flex rounded-xl bg-background px-5 py-3 text-sm font-semibold ring-1 ring-border hover:bg-secondary transition-colors"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>
      );
    }

    return (
      <div className="page-container py-16 text-center">
        <h1 className="text-2xl font-bold">Profile Currently Inactive</h1>
        <p className="mt-2 text-sm text-muted-foreground max-w-md mx-auto">
          This creator&apos;s pass has expired and their profile is temporarily inactive while awaiting renewal.
        </p>
        <Link
          to="/discover"
          className="mt-5 inline-flex rounded-xl bg-foreground px-5 py-3 text-sm font-semibold text-background hover:bg-foreground/90 transition-colors"
        >
          Discover Active Creators
        </Link>
      </div>
    );
  }

  const age = calculateAge(creator.birthDate);

  const profileSchema = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    "mainEntity": {
      "@type": "Person",
      "name": creator.displayName || creator.name,
      "description": creator.about || `Instagram creator and influencer based in ${creator.city}`,
      "image": creator.photo || "https://www.influencerdhundo.com/logo.png",
      "jobTitle": "Content Creator & Influencer",
      "homeLocation": {
        "@type": "Place",
        "name": [creator.locality, creator.city, creator.state].filter(Boolean).join(", "),
      },
      "sameAs": creator.instagram
        ? [getInstagramUrl(creator.instagram)]
        : [],
    },
  };

  const firstName = (creator.name || creator.displayName || "").split(" ")[0];
  const place = [creator.locality, creator.city, creator.state].filter(Boolean).join(", ");
  const placeLine = place
    ? `${place}${creator.pincode ? ` - ${creator.pincode}` : ""}`
    : creator.pincode
      ? `PIN: ${creator.pincode}`
      : "";

  const socialLink = "inline-flex size-12 items-center justify-center rounded-full bg-secondary ring-1 ring-border transition-[transform,background-color,box-shadow] duration-300 hover:-translate-y-0.5 hover:bg-card hover:shadow-card";

  return (
    <div className="pb-28 lg:pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profileSchema) }}
      />
      <div className="page-container py-10 md:py-16">
        {/* PREVIEW BANNER or BACK LINK */}
        {preview ? (
          <div className="flex flex-col items-start justify-between gap-3 rounded-2xl bg-card p-4 text-foreground shadow-card ring-1 ring-border sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary">
                <EyeSolidIcon className="size-4" />
              </span>
              <div>
                <p className="text-sm font-semibold">Profile preview</p>
                <p className="text-xs text-muted-foreground">
                  This is how your profile looks to businesses in the public directory.
                </p>
              </div>
            </div>
            <Link
              to="/creator/dashboard"
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full bg-secondary px-4 text-xs font-semibold text-foreground transition-colors hover:bg-secondary/70"
            >
              <ArrowLeft className="size-3.5" strokeWidth={3} />
              Back to dashboard
            </Link>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined" && window.history.length > 1) {
                window.history.back();
              } else {
                navigate({ to: "/discover" });
              }
            }}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full bg-card px-4 text-sm font-medium text-foreground ring-1 ring-border transition-colors duration-300 hover:bg-foreground hover:text-background"
          >
            <ArrowLeft className="size-4" strokeWidth={3} />
            Back to results
          </button>
        )}

        <div className="mt-8 grid gap-10 md:mt-12 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-14 xl:grid-cols-[420px_minmax(0,1fr)] xl:gap-20">
          {/* LEFT: the card's photo, grown up. Stays in view on wide screens. */}
          <aside className="space-y-3 lg:sticky lg:top-[108px] lg:self-start">
            <Reveal y={20}>
              <ProfilePhoto creator={creator} />
            </Reveal>
            <ActionBar
              creator={creator}
              business={business}
              isOwner={isOwner}
              preview={!!preview}
              className="hidden lg:flex"
            />
          </aside>

          {/* RIGHT: who they are, what they do, how they work, then how to reach them */}
          <div className="min-w-0 space-y-16 md:space-y-24">
            {/* Identity + the numbers a business compares first */}
            <section className="flex flex-col gap-6 rounded-3xl bg-card p-6 shadow-card ring-1 ring-border sm:p-8 md:p-10">
              <h1 className="-mb-1 font-display text-4xl leading-[1.05] font-semibold tracking-tight text-foreground sm:text-5xl md:text-6xl">
                {creator.name || creator.displayName}
              </h1>

              <div className="flex flex-col gap-2.5 text-base text-foreground sm:text-lg">
                {placeLine && (
                  <p className="flex items-start gap-2.5">
                    <PinSolidIcon className="mt-0.5 size-5 shrink-0 text-foreground sm:mt-1" />
                    <span className="min-w-0 break-words">{placeLine}</span>
                  </p>
                )}
                {age !== null && (
                  <p className="flex items-center gap-2.5">
                    <CakeSolidIcon className="size-5 shrink-0 text-foreground" />
                    <span>{age} yrs old</span>
                  </p>
                )}
                {creator.gender && (
                  <p className="flex items-center gap-2.5">
                    {creator.gender === "Female" ? (
                      <Venus className="size-5 shrink-0" strokeWidth={3} />
                    ) : creator.gender === "Male" ? (
                      <Mars className="size-5 shrink-0" strokeWidth={3} />
                    ) : (
                      <UserSolidIcon className="size-5 shrink-0" />
                    )}
                    <span>{creator.gender}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {creator.instagram && (
                  <a
                    href={getInstagramUrl(creator.instagram)}
                    target="_blank"
                    rel="noreferrer"
                    className={socialLink}
                    title={`Instagram: ${formatInstagramHandle(creator.instagram) || creator.instagram}`}
                    aria-label="Open Instagram profile"
                  >
                    <InstagramIcon className="size-6 shrink-0" />
                  </a>
                )}
                {creator.otherSocials?.map((s) => {
                  if (!s.handle || !s.handle.trim()) return null;
                  const platformLower = (s.platform || "").toLowerCase();
                  const cleanHandle = s.handle.trim();
                  const isFb = platformLower === "facebook" || platformLower === "fb";
                  const isYt = platformLower === "youtube" || platformLower === "yt";
                  const href = isFb
                    ? cleanHandle.startsWith("http")
                      ? cleanHandle
                      : `https://www.facebook.com/${cleanHandle.replace(/^@/, "")}`
                    : isYt
                      ? cleanHandle.startsWith("http")
                        ? cleanHandle
                        : `https://www.youtube.com/${cleanHandle.startsWith("@") ? cleanHandle : `@${cleanHandle}`}`
                      : null;
                  if (!href) return null;
                  const Icon = isFb ? FacebookIcon : YouTubeIcon;
                  return (
                    <a
                      key={s.platform}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      className={socialLink}
                      title={`${s.platform}: ${cleanHandle}`}
                      aria-label={`Open ${s.platform} profile`}
                    >
                      <Icon className="size-6 shrink-0" />
                    </a>
                  );
                })}
              </div>

              <dl className="grid grid-cols-3 divide-x divide-border rounded-2xl bg-secondary/70 py-4">
                <div className="px-3 sm:px-8">
                  <dt className="text-[11px] font-medium text-muted-foreground sm:text-xs">Audience</dt>
                  <dd className="mt-0.5 font-display text-lg font-semibold text-foreground sm:text-2xl">
                    {formatFollowers(creator.followers)}
                  </dd>
                  <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground sm:text-[11px]">
                    Instagram Followers
                  </p>
                </div>
                <div className="px-3 sm:px-8">
                  <dt className="text-[11px] font-medium text-muted-foreground sm:text-xs">Starting Rate</dt>
                  <dd className="mt-0.5 font-display text-lg font-semibold text-foreground sm:text-2xl">
                    {formatPrice(creator.startingPrice)}
                  </dd>
                  <p className="mt-0.5 text-[10px] leading-snug text-muted-foreground sm:text-[11px]">
                    Base Collab Fee
                  </p>
                </div>
                <div className="px-3 sm:px-8">
                  <dt className="text-[11px] font-medium text-muted-foreground sm:text-xs">
                    Content Delivered In
                  </dt>
                  <dd className="mt-0.5 font-display text-lg font-semibold text-foreground sm:text-2xl">
                    {creator.turnaround || "3–5 days"}
                  </dd>
                </div>
              </dl>
            </section>

            {/* About */}
            <Reveal y={20}>
              <section>
                <SectionTitle>About the Creator</SectionTitle>
                <p className="mt-8 max-w-[60ch] text-lg leading-[1.75] whitespace-pre-line text-foreground/80 md:mt-10 md:text-xl">
                  {creator.about || "No detailed bio provided by the creator."}
                </p>
              </section>
            </Reveal>

            {/* Niche, formats, languages */}
            {((creator.categories?.length ?? 0) > 0 ||
              (creator.contentTypes?.length ?? 0) > 0 ||
              (creator.languages?.length ?? 0) > 0) && (
              <Reveal y={20}>
                <section>
                  <SectionTitle>Niche, Formats &amp; Languages</SectionTitle>
                  <div className="mt-8 space-y-9 md:mt-10">
                    {(creator.categories?.length ?? 0) > 0 && (
                      <div>
                        <p className="text-base font-medium text-muted-foreground">
                          Primary Categories &amp; Niche
                        </p>
                        <div className="mt-3.5 flex flex-wrap gap-2.5">
                          {creator.categories.map((c) => (
                            <span
                              key={c}
                              className="inline-flex items-center rounded-full bg-secondary px-5 py-2 text-base font-semibold text-foreground ring-1 ring-border"
                            >
                              {c}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {(creator.contentTypes?.length ?? 0) > 0 && (
                      <div>
                        <p className="text-base font-medium text-muted-foreground">Content Formats</p>
                        <div className="mt-3.5 flex flex-wrap gap-2.5">
                          {creator.contentTypes.map((ct) => (
                            <span
                              key={ct}
                              className="inline-flex items-center rounded-full bg-card px-5 py-2 text-base font-medium text-foreground ring-1 ring-border"
                            >
                              {ct}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {(creator.languages?.length ?? 0) > 0 && (
                      <div>
                        <p className="text-base font-medium text-muted-foreground">Languages Spoken</p>
                        <div className="mt-3.5 flex flex-wrap gap-2.5">
                          {creator.languages.map((lang) => (
                            <span
                              key={lang}
                              className="inline-flex items-center rounded-full bg-card px-5 py-2 text-base font-medium text-foreground ring-1 ring-border"
                            >
                              {lang}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              </Reveal>
            )}

            {/* Collaboration terms */}
            <Reveal y={20}>
              <section>
                <SectionTitle>Collaboration Details &amp; Terms</SectionTitle>
                <dl className="mt-8 divide-y divide-border rounded-3xl bg-card px-7 shadow-card ring-1 ring-border sm:px-10 md:mt-10">
                  <TermRow icon={BriefcaseSolidIcon} label="Collaboration Type">
                    {formatCollabType(creator.collabType)}
                  </TermRow>
                  <TermRow icon={GiftSolidIcon} label="Accepts Products / Deliveries">
                    {creator.acceptsProducts || "Depends"}
                    {creator.acceptsProducts === "Depends" &&
                      creator.acceptsProductsDetails &&
                      !creator.acceptsProductsDetails.trim().startsWith("[") && (
                        <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                          ({creator.acceptsProductsDetails})
                        </span>
                      )}
                  </TermRow>
                  <TermRow icon={PlaneSolidIcon} label="Travel Availability">
                    {creator.travels
                      ? (creator.travelRange ?? "Anywhere within my city")
                      : "Does not travel"}
                  </TermRow>
                </dl>
              </section>
            </Reveal>

            {/* Contact comes last: first get to know the creator, then reach out. The bar under the photo (fixed bar on phones) keeps the main action in reach. */}
            <Reveal y={20}>
              <ContactPanel
                creator={creator}
                firstName={firstName}
                business={business}
                isOwner={isOwner}
                onAction={handleContactAction}
                onUnlock={() => {
                  handleContactAction("unlock_attempt");
                  navigate({
                    to: "/business/signup",
                    search: { redirect: `/creators/${creator.id}` },
                  });
                }}
              />
            </Reveal>

            {/* REPORT (hidden in preview mode) */}
            {!preview && (
              <div>
                {reported ? (
                  <p className="text-sm font-medium text-tealdeep">
                    Thanks — this profile has been reported for review.
                  </p>
                ) : reportOpen ? (
                  <Card>
                    <h2 className="text-lg">Report this profile</h2>
                    <div className="mt-4 space-y-4">
                      <Field label="Reason">
                        <Select value={reason} onChange={(e) => setReason(e.target.value)}>
                          {REPORT_REASONS.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="Details (optional)">
                        <TextArea
                          maxLength={500}
                          value={details}
                          onChange={(e) => setDetails(e.target.value)}
                          placeholder="Tell us what's wrong with this profile"
                        />
                      </Field>
                      <div className="flex gap-2">
                        <Button
                          variant="ink"
                          onClick={() => {
                            addReport({ creatorId: creator.id, reason, details });
                            setReportOpen(false);
                            setReported(true);
                          }}
                        >
                          Submit report
                        </Button>
                        <Button variant="ghost" onClick={() => setReportOpen(false)}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </Card>
                ) : (
                  <button
                    onClick={() => setReportOpen(true)}
                    className="cursor-pointer text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
                  >
                    Report this profile
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* PHONES AND TABLETS: slim bar, one saffron button. (Wide screens keep it under the photo.) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 lg:hidden">
        <div className="page-container pointer-events-auto pb-4">
          <ActionBar creator={creator} business={business} isOwner={isOwner} preview={!!preview} />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pieces of the profile                                               */
/* ------------------------------------------------------------------ */

type BusinessState = ReturnType<typeof useAppState>["business"];

const ctaPrimary =
  "press inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-saffronhover";
const ctaSoft =
  "inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-secondary px-5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary/70";

/** Section title: the same pill as the home page titles. */
function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="inline-flex max-w-full items-center rounded-full bg-card px-6 py-2.5 font-display text-2xl leading-none font-semibold shadow-card ring-1 ring-border md:px-8 md:py-3.5 md:text-4xl">
      {children}
      <span className="text-primary">.</span>
    </h2>
  );
}

/** The creator's photo, same 4:5 crop as the Discover card. No photo: the card's initials tile. */
function ProfilePhoto({ creator }: { creator: Creator }) {
  const [failed, setFailed] = useState(false);
  const show = Boolean(creator.photo) && !failed;
  const initials = initialsOf(creator.name || creator.displayName || "");

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-secondary shadow-card ring-1 ring-border sm:aspect-[16/10] lg:aspect-[4/5]">
      {show ? (
        <img
          src={creator.photo}
          alt={creator.name}
          width={816}
          height={1088}
          onError={() => setFailed(true)}
          className="size-full object-cover object-top"
        />
      ) : (
        <div
          className={cn("absolute inset-0 flex items-center justify-center", toneOf(creator.name || ""))}
          aria-hidden="true"
        >
          <span className="flex size-32 items-center justify-center rounded-full font-display text-5xl font-semibold text-background/90 ring-1 ring-background/20">
            {initials || <UserSolidIcon className="size-14" />}
          </span>
        </div>
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/55 to-transparent" />
      <span className="absolute top-4 left-4 rounded-full bg-card px-3.5 py-1.5 text-xs font-semibold text-foreground">
        {formatCollabType(creator.collabType)}
      </span>
      <span className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-card px-3.5 py-1.5 text-xs font-semibold text-foreground">
        <span className="size-2 rounded-full bg-teal" aria-hidden="true" />
        Active Creator
      </span>
    </div>
  );
}

/** Price + the one action that matters. Black bar, a single saffron button. */
function ActionBar({
  creator,
  business,
  isOwner,
  preview,
  className,
}: {
  creator: Creator;
  business: BusinessState;
  isOwner: boolean;
  preview: boolean;
  className?: string;
}) {
  let action: ReactNode;
  if (isOwner) {
    action = (
      <div className="flex items-center gap-2">
        <Link to="/creator/dashboard" className={ctaPrimary}>
          Dashboard
        </Link>
        <Link to="/creator/register" className={ctaSoft}>
          Edit Profile
        </Link>
      </div>
    );
  } else if (preview) {
    action = (
      <Link to="/creator/register" className={ctaPrimary}>
        Edit profile
      </Link>
    );
  } else if (business) {
    action = (
      <a href={`tel:${(creator.contact.phone || "").replace(/\s/g, "")}`} className={ctaPrimary}>
        Call Creator
      </a>
    );
  } else {
    action = (
      <Link to="/business/signup" search={{ redirect: `/creators/${creator.id}` }} className={ctaPrimary}>
        Contact Creator
      </Link>
    );
  }

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 rounded-2xl bg-card p-3 pl-5 shadow-pop ring-1 ring-border",
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">Starting from</p>
        <p className="font-display text-xl leading-tight font-semibold text-foreground sm:text-2xl">
          {formatPrice(creator.startingPrice)}
        </p>
      </div>
      {action}
    </div>
  );
}

type IconType = ComponentType<{ className?: string }>;

function TermRow({
  icon: Icon,
  label,
  children,
}: {
  icon: IconType;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 py-6 sm:flex-row sm:items-center sm:justify-between sm:gap-6 md:py-8">
      <dt className="flex items-center gap-2.5 text-sm text-muted-foreground sm:text-base">
        <Icon className="size-4 shrink-0" />
        {label}
      </dt>
      <dd className="font-display text-lg font-semibold text-foreground sm:text-right">{children}</dd>
    </div>
  );
}

function ContactRow({
  icon: Icon,
  label,
  value,
  hint,
  href,
  external,
  primary,
  onClick,
}: {
  icon: IconType;
  label: string;
  value?: string;
  hint: string;
  href?: string;
  external?: boolean;
  primary?: boolean;
  onClick?: () => void;
}) {
  if (!href || !value) {
    return (
      <div className="flex items-center gap-4 rounded-2xl bg-secondary/40 px-5 py-4 text-muted-foreground">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-card">
          <Icon className="size-5" />
        </span>
        <span className="min-w-0">
          <span className="block text-sm">{label}</span>
          <span className="block text-base">Not provided</span>
        </span>
      </div>
    );
  }
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
      onClick={onClick}
      className={cn(
        "group flex items-center gap-4 rounded-2xl px-5 py-4 transition-colors duration-300",
        primary
          ? "bg-primary text-primary-foreground hover:bg-saffronhover"
          : "bg-secondary/70 text-foreground hover:bg-foreground hover:text-background",
      )}
    >
      <span
        className={cn(
          "flex size-11 shrink-0 items-center justify-center rounded-full",
          primary ? "bg-black/10" : "bg-card text-foreground",
        )}
      >
        <Icon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span
          className={cn(
            "block text-sm transition-colors duration-300",
            primary ? "text-primary-foreground/70" : "text-muted-foreground group-hover:text-background/70",
          )}
        >
          {label}
        </span>
        <span className="block truncate font-display text-lg font-semibold">{value}</span>
      </span>
      <span className="hidden shrink-0 text-sm font-medium sm:block">{hint}</span>
    </a>
  );
}

function ContactPanel({
  creator,
  firstName,
  business,
  isOwner,
  onAction,
  onUnlock,
}: {
  creator: Creator;
  firstName: string;
  business: BusinessState;
  isOwner: boolean;
  onAction: (type: "phone" | "whatsapp" | "email") => void;
  onUnlock: () => void;
}) {
  if (business) {
    const wa = creator.contact.whatsapp || creator.contact.phone;
    return (
      <section className="rounded-3xl bg-card p-7 shadow-card ring-1 ring-border sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-foreground md:text-3xl">
              Contact {firstName}
              <span className="text-primary">.</span>
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
              Reach out directly — the collaboration is between you and the creator.
            </p>
          </div>
          <span className="rounded-full bg-secondary px-3.5 py-1.5 text-xs font-semibold text-tealdeep">
            ✓ Unlocked Business Access
          </span>
        </div>
        <div className="mt-8 space-y-3">
          <ContactRow
            primary
            icon={WhatsAppSolidIcon}
            label="WhatsApp"
            value={wa}
            hint="Open WhatsApp →"
            href={wa ? `https://wa.me/${wa.replace(/\D/g, "")}` : undefined}
            external
            onClick={() => onAction("whatsapp")}
          />
          <ContactRow
            icon={PhoneSolidIcon}
            label="Phone"
            value={creator.contact.phone}
            hint="Click to call →"
            href={
              creator.contact.phone ? `tel:${creator.contact.phone.replace(/\s/g, "")}` : undefined
            }
            onClick={() => onAction("phone")}
          />
          <ContactRow
            icon={MailSolidIcon}
            label="Email"
            value={creator.contact.email}
            hint="Send email →"
            href={creator.contact.email ? `mailto:${creator.contact.email}` : undefined}
            onClick={() => onAction("email")}
          />
        </div>
      </section>
    );
  }

  if (isOwner) {
    return (
      <section className="rounded-3xl bg-card p-7 shadow-card ring-1 ring-border sm:p-10">
        <h2 className="font-display text-2xl font-semibold text-foreground">This is your public profile</h2>
        <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
          Businesses see this page when discovering your profile in the directory.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/creator/dashboard"
            className="inline-flex min-h-11 items-center rounded-full bg-foreground px-6 text-sm font-semibold text-background transition-colors hover:bg-foreground/85"
          >
            Go to Dashboard
          </Link>
          <Link
            to="/creator/register"
            className="inline-flex min-h-11 items-center rounded-full bg-card px-6 text-sm font-semibold text-foreground ring-1 ring-input transition-colors hover:bg-secondary"
          >
            Edit Profile
          </Link>
        </div>
      </section>
    );
  }

  // Visitor: the three ways to reach them are shown locked (no real details), then one button.
  return (
    <section className="rounded-3xl bg-card p-7 shadow-card ring-1 ring-border sm:p-10">
      <h2 className="font-display text-2xl font-semibold text-foreground md:text-3xl">
        Want to contact this creator?
      </h2>
      <p className="mt-1.5 text-sm text-muted-foreground sm:text-base">
        Create a free account to view their contact details.
      </p>
      <div className="mt-8 flex flex-col items-start gap-5">
        <div className="flex flex-wrap gap-2" aria-hidden="true">
          {(
            [
              ["Phone", PhoneSolidIcon],
              ["WhatsApp", WhatsAppSolidIcon],
              ["Email", MailSolidIcon],
            ] as [string, IconType][]
          ).map(([label, Icon]) => (
            <span
              key={label}
              className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-medium text-muted-foreground"
            >
              <Icon className="size-4" />
              {label}
              <LockSolidIcon className="size-4 shrink-0 text-foreground" />
            </span>
          ))}
        </div>
        <Magnetic>
          <button type="button" onClick={onUnlock} className={cn(ctaPrimary, "cursor-pointer px-8 text-base")}>
            Contact Creator
          </button>
        </Magnetic>
      </div>
    </section>
  );
}

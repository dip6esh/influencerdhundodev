import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Card, Chip, DatePicker, Field, SectionEyebrow, StatusPill, TextArea, TextInput } from "@/components/ui-kit";
import { useAppState, type BusinessAccount } from "@/lib/app-state";
import { AdminStateProvider, useAdminState } from "@/lib/admin-state";
import {
  supabaseDb,
  type DiscountCode,
  type WebsiteVisit,
  type VisitorPlaceSummary,
  type ContactInquiryRecord,
  type CityCreatorDemand,
} from "@/lib/supabase";
import {
  CATEGORIES,
  CITIES,
  COLLAB_TYPES,
  CONTENT_TYPES,
  formatFollowers,
  formatPrice,
  getCreatorProfileSlug,
  GENDERS,
  LANGUAGES,
  PLANS,
  TRAVEL_RANGES,
  TURNAROUNDS,
  type Creator,
  type CreatorStatus,
  type ReferralWithdrawalRequest,
  type SpecialReferralProgram,
  type SpecialReferralStatus,
} from "@/lib/directory-data";
import { sendCreatorEmailFn } from "@/lib/email";
import {
  ShieldCheck,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Tag,
  Plus,
  Copy,
  Check,
  Clock,
  Trash2,
  Calendar,
  Pencil,
  X,
  Sparkles,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  UserCheck,
  User,
  Users,
  Globe,
  Globe2,
  Mail,
  Phone,
  Layers,
  Camera,
  Upload,
  Search,
  IndianRupee,
  Loader2,
  BarChart3,
  Smartphone,
  Monitor,
  Tablet,
  MapPin,
  Activity,
  Share2,
  ArrowUpRight,
  Radio,
  ExternalLink,
  Zap,
  CreditCard,
  MessageSquare,
  PhoneCall,
  Award,
  AlertTriangle,
  TrendingUp,
  Building2,
  Wallet,
  Download,
  Target,
  Flame,
  Menu,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Influencer Dhundo" },
      {
        name: "description",
        content:
          "Platform admin view: manage creators, statuses, featured profiles, categories, locations, subscriptions, businesses and reported profiles.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

const TABS = [
  "Analytics",
  "Creators",
  "Discount Codes",
  "Subscriptions",
  "Special Referrals",
  "Businesses",
  "Reports",
  "Taxonomy",
] as const;

const STATUSES: CreatorStatus[] = [
  "Draft",
  "Inactive",
  "Active",
  "Expired",
  "Suspended",
];

const ADMIN_UNLOCKED_STORAGE_KEY = "cc_admin_unlocked_v2";
const ADMIN_MASTER_SECRET_KEY =
  (import.meta.env["VITE_ADMIN_ACCESS_KEY"] as string | undefined)?.trim() ||
  "connectme2infludhund";

function isLocalEnvironment() {
  if (typeof window === "undefined") {
    return false;
  }
  const host = window.location.hostname;
  return (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host.endsWith(".local")
  );
}

function checkIsAdminAuthorized(): boolean {
  if (typeof window === "undefined") {
    return false; // Always return false during SSR so public HTML is 100% 404
  }

  // 1. Localhost / Local dev is always unlocked
  if (isLocalEnvironment()) {
    return true;
  }

  // 2. Check if URL contains secret master key (?key=... or ?access_key=... or ?secret=... or ?pass=...)
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const keyParam =
      urlParams.get("key") ||
      urlParams.get("access_key") ||
      urlParams.get("secret") ||
      urlParams.get("pass");

    if (keyParam && keyParam.trim() === ADMIN_MASTER_SECRET_KEY) {
      // Valid master key provided! Authorize this browser
      // Remembered for this tab only: closing the tab (or opening a new one) needs the key again.
      sessionStorage.setItem(ADMIN_UNLOCKED_STORAGE_KEY, "true");

      // Strip secret key from URL bar
      urlParams.delete("key");
      urlParams.delete("access_key");
      urlParams.delete("secret");
      urlParams.delete("pass");
      const cleanSearch = urlParams.toString();
      const newUrl =
        window.location.pathname + (cleanSearch ? `?${cleanSearch}` : "") + window.location.hash;
      window.history.replaceState({}, "", newUrl);

      return true;
    }
  } catch {
    // Ignore URL parse errors
  }

  // 3. Still unlocked in this tab (the key was stripped from the URL after it was used)
  try {
    // Older versions kept the unlock flag in localStorage forever; remove it so /admin stays closed.
    localStorage.removeItem(ADMIN_UNLOCKED_STORAGE_KEY);
    if (sessionStorage.getItem(ADMIN_UNLOCKED_STORAGE_KEY) === "true") {
      return true;
    }
  } catch {
    // Ignore storage errors
  }

  // Unauthorized -> Cloak portal as 404
  return false;
}

function lockAndCloakAdminPortal() {
  try {
    localStorage.removeItem(ADMIN_UNLOCKED_STORAGE_KEY);
    sessionStorage.removeItem(ADMIN_UNLOCKED_STORAGE_KEY);
  } catch {
    // ignore
  }
  window.location.href = "/admin";
}

function AdminPage() {
  const [authorized, setAuthorized] = useState<boolean>(false);
  const [checked, setChecked] = useState<boolean>(false);

  useEffect(() => {
    const isAuth = checkIsAdminAuthorized();
    setAuthorized(isAuth);
    setChecked(true);
  }, []);

  // During SSR or if unauthorized -> 100% 404 Page Not Found
  if (!checked || !authorized) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-background px-4 py-16">
        <div className="max-w-md text-center">
          <h1 className="font-display text-7xl font-semibold text-foreground">404</h1>
          <h2 className="mt-4 text-xl font-medium">Page not found</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            This page doesn't exist or has been moved.
          </p>
          <div className="mt-6">
            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-all"
            >
              Go home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <AdminStateProvider>
      <AdminPageContent />
    </AdminStateProvider>
  );
}

function AdminPageContent() {
  const { adminUser, adminLoading } = useAdminState();

  if (adminLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="size-8 animate-spin rounded-full border-2 border-border border-t-foreground" />
      </div>
    );
  }

  if (!adminUser) {
    return <AdminAuthBox />;
  }

  return <AdminDashboard />;
}

// ─────────────────────────────────────────────────────────────────────────────
// Admin Auth Box (Sign In Only)
// ─────────────────────────────────────────────────────────────────────────────
function AdminAuthBox() {
  const { loginAdmin } = useAdminState();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async () => {
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your admin email and password.");
      return;
    }

    setLoading(true);

    try {
      const result = await supabaseDb.signInAdmin(email.trim(), password);
      if ("error" in result) {
        setError(result.error);
        return;
      }
      loginAdmin(result);
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSubmit();
  };

  return (
    <div className="min-h-[75vh] bg-secondary/50 pb-16">
      {/* Decorative blobs */}
      <div className="pointer-events-none fixed -top-24 -right-24 size-80 rounded-full bg-saffrondeep/10 blur-3xl" />
      <div className="pointer-events-none fixed bottom-0 -left-24 size-72 rounded-full bg-accent/10 blur-3xl" />

      <section className="relative overflow-hidden pt-12 pb-8 md:pt-16 md:pb-12">
        <div className="relative mx-auto flex max-w-5xl flex-col items-center px-5 text-center">
          <div className="max-w-xl w-full">
            <SectionEyebrow>
              <span className="flex items-center justify-center gap-1.5">
                <Lock className="size-3" />
                Restricted Access
              </span>
            </SectionEyebrow>
            <div className="mt-2 flex items-center justify-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-2xl bg-foreground/10 text-foreground ring-1 ring-border">
                <ShieldCheck className="size-6" />
              </div>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-balance md:text-4xl">
                Admin Sign In
              </h1>
            </div>
            <p className="mt-3 text-sm text-pretty text-muted-foreground">
              Sign in with your administrator credentials to access the portal.
            </p>
          </div>

          <div className="mt-8 w-full max-w-md">
            <Card className="glass-card rounded-2xl border border-border/80 p-6 text-left shadow-xl sm:rounded-3xl sm:p-8">
              <div className="space-y-4">
                <Field label="Admin Email">
                  <TextInput
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onKeyDown={handleKey}
                    placeholder="admin@influencerdhundo.com"
                    autoFocus
                  />
                </Field>

                <Field label="Password">
                  <div className="relative">
                    <TextInput
                      type={showPwd ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyDown={handleKey}
                      placeholder="Enter admin password"
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                      aria-label={showPwd ? "Hide password" : "Show password"}
                    >
                      {showPwd ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                </Field>

                {error ? (
                  <div className="rounded-xl bg-rose/10 p-3 text-xs font-medium text-rose">
                    {error}
                  </div>
                ) : null}

                <Button
                  variant="ink"
                  className="w-full justify-center py-3 font-semibold cursor-pointer"
                  disabled={loading}
                  onClick={handleSubmit}
                >
                  {loading ? "Signing in..." : "Sign In to Admin"}
                </Button>
              </div>

              <div className="mt-5 border-t border-border pt-4 flex items-center justify-between text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="size-4 text-emerald-600 dark:text-emerald-400" />
                  Secured · Admin access only
                </span>
                <button
                  type="button"
                  onClick={lockAndCloakAdminPortal}
                  className="inline-flex items-center gap-1 text-muted-foreground hover:text-rose transition-colors cursor-pointer"
                  title="Remove browser authorization and revert to 404"
                >
                  <Lock className="size-3" />
                  Lock & Cloak
                </button>
              </div>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Analytics & Traffic Footprint View
// ─────────────────────────────────────────────────────────────────────────────
function formatTimeAgo(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 45) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h ago`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay}d ago`;
}

function getSourceStyle(source: string) {
  const s = source.toLowerCase();
  if (s.includes("instagram")) {
    return {
      bg: "bg-gradient-to-r from-pink-500/15 via-rose-500/15 to-amber-500/15 text-pink-600 dark:text-pink-400 border-pink-500/30",
      dot: "bg-pink-500",
      bar: "bg-gradient-to-r from-pink-500 to-rose-500",
    };
  }
  if (s.includes("whatsapp")) {
    return {
      bg: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
      dot: "bg-emerald-500",
      bar: "bg-emerald-500",
    };
  }
  if (s.includes("google")) {
    return {
      bg: "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30",
      dot: "bg-sky-500",
      bar: "bg-sky-500",
    };
  }
  if (s.includes("facebook")) {
    return {
      bg: "bg-blue-600/15 text-blue-600 dark:text-blue-400 border-blue-500/30",
      dot: "bg-blue-600",
      bar: "bg-blue-600",
    };
  }
  if (s.includes("youtube")) {
    return {
      bg: "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30",
      dot: "bg-red-500",
      bar: "bg-red-500",
    };
  }
  if (s.includes("twitter") || s.includes("x.com")) {
    return {
      bg: "bg-foreground/10 text-foreground border-border",
      dot: "bg-foreground",
      bar: "bg-foreground",
    };
  }
  return {
    bg: "bg-secondary text-muted-foreground border-border",
    dot: "bg-muted-foreground",
    bar: "bg-primary",
  };
}

function formatPlaceDate(isoString?: string) {
  if (!isoString) return "—";
  try {
    const d = new Date(isoString);
    return d.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return isoString;
  }
}

function formatPlaceDateTime(isoString?: string) {
  if (!isoString) return "—";
  try {
    const d = new Date(isoString);
    const now = new Date();
    const isToday = d.toDateString() === now.toDateString();
    const timeStr = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
    if (isToday) return `Today, ${timeStr}`;
    return `${d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}, ${timeStr}`;
  } catch {
    return isoString;
  }
}

function getCountryFlag(code?: string, countryName?: string) {
  if (!code && !countryName) return "🌐";
  const c = (code || "").toUpperCase();
  if (c === "IN" || countryName?.toLowerCase() === "india") return "🇮🇳";
  if (c === "US" || countryName?.toLowerCase().includes("united states")) return "🇺🇸";
  if (c === "GB" || countryName?.toLowerCase().includes("united kingdom")) return "🇬🇧";
  if (c === "CA" || countryName?.toLowerCase().includes("canada")) return "🇨🇦";
  if (c === "AE" || countryName?.toLowerCase().includes("emirates")) return "🇦🇪";
  if (c === "SG" || countryName?.toLowerCase().includes("singapore")) return "🇸🇬";
  if (c === "AU" || countryName?.toLowerCase().includes("australia")) return "🇦🇺";
  if (c === "DE" || countryName?.toLowerCase().includes("germany")) return "🇩🇪";
  return "🌐";
}

function getTimeRemainingText(expiresAt?: string) {
  if (!expiresAt) return "Unknown";
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return "Expired";
  const hours = Math.floor(diff / (1000 * 60 * 60));
  if (hours < 1) {
    const mins = Math.floor(diff / (1000 * 60));
    return `${mins}m left`;
  }
  if (hours < 24) {
    return `${hours}h left`;
  }
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;
  return `${days}d ${remHours}h left`;
}

function exportCreatorsToCsv(list: Creator[], filterName = "all") {
  if (!list.length) return;
  const headers = [
    "ID",
    "Name",
    "Display Name",
    "Status",
    "Phone",
    "WhatsApp",
    "Email",
    "Instagram",
    "Followers",
    "Categories",
    "Content Types",
    "Languages",
    "Collab Type",
    "Starting Price (INR)",
    "City",
    "Locality",
    "State",
    "Pincode",
    "Travels",
    "Accepts Products",
    "Product Details",
    "Turnaround",
    "Featured",
    "Subscription Expiry",
    "Referral Code",
    "Referred By",
  ];

  const rows = list.map((c) => [
    `"${(c.id || "").replace(/"/g, '""')}"`,
    `"${(c.name || "").replace(/"/g, '""')}"`,
    `"${(c.displayName || "").replace(/"/g, '""')}"`,
    `"${(c.status || "").replace(/"/g, '""')}"`,
    `"${(c.contact?.phone || "").replace(/"/g, '""')}"`,
    `"${(c.contact?.whatsapp || c.contact?.phone || "").replace(/"/g, '""')}"`,
    `"${(c.contact?.email || "").replace(/"/g, '""')}"`,
    `"${(c.instagram || "").replace(/"/g, '""')}"`,
    c.followers || 0,
    `"${(c.categories || []).join(", ").replace(/"/g, '""')}"`,
    `"${(c.contentTypes || []).join(", ").replace(/"/g, '""')}"`,
    `"${(c.languages || []).join(", ").replace(/"/g, '""')}"`,
    `"${(c.collabType || "").replace(/"/g, '""')}"`,
    c.startingPrice || 0,
    `"${(c.city || "").replace(/"/g, '""')}"`,
    `"${(c.locality || "").replace(/"/g, '""')}"`,
    `"${(c.state || "").replace(/"/g, '""')}"`,
    `"${(c.pincode || "").replace(/"/g, '""')}"`,
    c.travels ? "Yes" : "No",
    `"${(c.acceptsProducts || "").replace(/"/g, '""')}"`,
    `"${(c.acceptsProductsDetails || "").replace(/"/g, '""')}"`,
    `"${(c.turnaround || "").replace(/"/g, '""')}"`,
    c.featured ? "Yes" : "No",
    c.subscriptionExpiresAt ? new Date(c.subscriptionExpiresAt).toISOString() : "",
    `"${(c.referralCode || "").replace(/"/g, '""')}"`,
    `"${(c.referredBy || "").replace(/"/g, '""')}"`,
  ]);

  const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `influencer-dhundo-creators-${filterName}-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function exportBusinessesToCsv(list: BusinessAccount[]) {
  if (!list.length) return;
  const headers = [
    "ID",
    "Company / Brand Name",
    "Contact Person",
    "Mobile / WhatsApp",
    "Email",
    "Created At",
  ];

  const rows = list.map((b) => [
    `"${(b.id || "").replace(/"/g, '""')}"`,
    `"${(b.businessName || "").replace(/"/g, '""')}"`,
    `"${(b.name || "").replace(/"/g, '""')}"`,
    `"${(b.mobile || "").replace(/"/g, '""')}"`,
    `"${(b.email || "").replace(/"/g, '""')}"`,
    b.createdAt ? new Date(b.createdAt).toISOString() : "",
  ]);

  const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `influencer-dhundo-businesses-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function exportInquiriesToCsv(inquiries: ContactInquiryRecord[]) {
  if (!inquiries || inquiries.length === 0) return;
  const headers = [
    "Date & Time",
    "Inquiry Type",
    "Creator Name",
    "Creator ID",
    "Business / Brand Name",
    "Business ID",
    "City",
    "State / Region",
    "Country",
    "Device",
  ];
  const rows = inquiries.map((inq) => [
    inq.createdAt ? new Date(inq.createdAt).toISOString() : "",
    inq.contactType,
    `"${(inq.creatorName || "").replace(/"/g, '""')}"`,
    inq.creatorId || "",
    `"${(inq.businessName || "Anonymous Brand").replace(/"/g, '""')}"`,
    inq.businessId || "",
    `"${(inq.city || "Unknown City").replace(/"/g, '""')}"`,
    `"${(inq.region || "Unknown Region").replace(/"/g, '""')}"`,
    inq.country || "India",
    inq.deviceType || "Desktop",
  ]);
  const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `influencer-dhundo-brand-inquiries-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function exportCityDemandToCsv(demand: CityCreatorDemand[]) {
  if (!demand || demand.length === 0) return;
  const headers = [
    "Rank",
    "City",
    "State / Region",
    "Country",
    "Total Creator Profile Views",
    "Unique Creators Explored",
    "Top Discovered Creators",
    "Last Viewed At",
  ];
  const rows = demand.map((d, idx) => [
    idx + 1,
    `"${(d.city || "").replace(/"/g, '""')}"`,
    `"${(d.region || "").replace(/"/g, '""')}"`,
    `"${(d.country || "India").replace(/"/g, '""')}"`,
    d.totalCreatorViews,
    d.uniqueCreatorsViewed,
    `"${(d.topCreators || []).map((c) => `${c.creator_name} (${c.views} views)`).join("; ").replace(/"/g, '""')}"`,
    d.lastViewedAt ? new Date(d.lastViewedAt).toISOString() : "",
  ]);
  const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `influencer-dhundo-city-creator-demand-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function AnalyticsTabContent({
  visits,
  loading,
  range,
  setRange,
  autoRefresh,
  setAutoRefresh,
  onRefresh,
  creators,
  visitorPlaces,
  loadingPlaces,
  placesScope,
  setPlacesScope,
  contactInquiries,
  loadingInquiries,
  cityDemand,
  loadingCityDemand,
}: {
  visits: WebsiteVisit[];
  loading: boolean;
  range: "today" | "7d" | "30d" | "all";
  setRange: (r: "today" | "7d" | "30d" | "all") => void;
  autoRefresh: boolean;
  setAutoRefresh: (val: boolean) => void;
  onRefresh: () => void;
  creators: Creator[];
  visitorPlaces: VisitorPlaceSummary[];
  loadingPlaces: boolean;
  placesScope: "all" | "30d" | "7d" | "today";
  setPlacesScope: (scope: "all" | "30d" | "7d" | "today") => void;
  contactInquiries: ContactInquiryRecord[];
  loadingInquiries: boolean;
  cityDemand: CityCreatorDemand[];
  loadingCityDemand: boolean;
}) {
  const [placesSearch, setPlacesSearch] = useState("");
  const [countryFilter, setCountryFilter] = useState<"all" | "IN" | "global">("all");
  const [placesSort, setPlacesSort] = useState<"visits" | "unique" | "recent" | "alpha">("visits");
  const [showAllPlaces, setShowAllPlaces] = useState(false);
  const [selectedCityFilter, setSelectedCityFilter] = useState<string | null>(null);

  // Inquiries UI state
  const [inquiryTypeFilter, setInquiryTypeFilter] = useState<"all" | "whatsapp" | "phone" | "email" | "unlock_attempt">("all");
  const [inquirySearch, setInquirySearch] = useState("");
  const [showAllInquiries, setShowAllInquiries] = useState(false);

  // City-to-Creator Demand UI state
  const [demandSearch, setDemandSearch] = useState("");
  const [showAllDemand, setShowAllDemand] = useState(false);

  const filteredPlaces = useMemo(() => {
    let list = [...(visitorPlaces || [])];

    if (countryFilter === "IN") {
      list = list.filter((p) => p.countryCode === "IN" || p.country.toLowerCase() === "india");
    } else if (countryFilter === "global") {
      list = list.filter((p) => p.countryCode !== "IN" && p.country.toLowerCase() !== "india");
    }

    const q = placesSearch.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.city.toLowerCase().includes(q) ||
          p.region.toLowerCase().includes(q) ||
          p.country.toLowerCase().includes(q)
      );
    }

    list.sort((a, b) => {
      if (placesSort === "visits") return b.totalVisits - a.totalVisits;
      if (placesSort === "unique") return b.uniqueVisitors - a.uniqueVisitors;
      if (placesSort === "recent") return new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime();
      if (placesSort === "alpha") return a.city.localeCompare(b.city);
      return 0;
    });

    return list;
  }, [visitorPlaces, countryFilter, placesSearch, placesSort]);

  const totalPlacesVisits = useMemo(() => {
    return (visitorPlaces || []).reduce((sum, p) => sum + p.totalVisits, 0);
  }, [visitorPlaces]);

  const maxCityVisits = useMemo(() => {
    return (visitorPlaces || []).length > 0 ? Math.max(...visitorPlaces.map((p) => p.totalVisits)) : 1;
  }, [visitorPlaces]);

  const handleExportPlacesCsv = () => {
    if (!visitorPlaces || visitorPlaces.length === 0) return;
    const headers = ["Rank", "City", "State/Region", "Country", "Country Code", "Total Pageviews", "Unique Visitors", "First Seen", "Last Seen"];
    const rows = filteredPlaces.map((p, idx) => [
      idx + 1,
      `"${p.city.replace(/"/g, '""')}"`,
      `"${p.region.replace(/"/g, '""')}"`,
      `"${p.country.replace(/"/g, '""')}"`,
      p.countryCode,
      p.totalVisits,
      p.uniqueVisitors,
      p.firstSeen ? new Date(p.firstSeen).toISOString() : "",
      p.lastSeen ? new Date(p.lastSeen).toISOString() : "",
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `influencer-dhundo-visitor-places-${placesScope}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const stats = useMemo(() => {
    const totalViews = visits.length;
    const uniqueSessionIds = new Set(visits.map((v) => v.sessionId));
    const uniqueVisitors = uniqueSessionIds.size;

    // Today vs Yesterday Traffic
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
    const todayVisitsCount = visits.filter(
      (v) => new Date(v.createdAt).getTime() >= startOfToday,
    ).length;
    const yesterdayVisitsCount = visits.filter((v) => {
      const t = new Date(v.createdAt).getTime();
      return t >= startOfYesterday && t < startOfToday;
    }).length;
    const dayTrendDiff = todayVisitsCount - yesterdayVisitsCount;
    const dayTrendPct = yesterdayVisitsCount
      ? Math.round(((todayVisitsCount - yesterdayVisitsCount) / yesterdayVisitsCount) * 100)
      : todayVisitsCount > 0
      ? 100
      : 0;

    // Devices
    const mobileCount = visits.filter((v) => v.deviceType === "Mobile").length;
    const desktopCount = visits.filter((v) => v.deviceType === "Desktop").length;
    const tabletCount = visits.filter((v) => v.deviceType === "Tablet").length;
    const mobilePct = totalViews ? Math.round((mobileCount / totalViews) * 100) : 0;
    const desktopPct = totalViews ? Math.round((desktopCount / totalViews) * 100) : 0;
    const tabletPct = totalViews ? Math.round((tabletCount / totalViews) * 100) : 0;

    // Cities
    const cityMap = new Map<string, { city: string; region: string; country: string; count: number }>();
    visits.forEach((v) => {
      const city = v.city || "Unknown City";
      const region = v.region || "";
      const country = v.country || "India";
      const key = `${city}-${region}`;
      const existing = cityMap.get(key) || { city, region, country, count: 0 };
      existing.count += 1;
      cityMap.set(key, existing);
    });
    const topCities = Array.from(cityMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
      .map((c) => ({
        ...c,
        percentage: totalViews ? Math.round((c.count / totalViews) * 100) : 0,
      }));

    // States / Regions
    const regionMap = new Map<string, number>();
    visits.forEach((v) => {
      const reg = v.region && v.region !== "Unknown Region" ? v.region : "Other Region";
      regionMap.set(reg, (regionMap.get(reg) || 0) + 1);
    });
    const topRegions = Array.from(regionMap.entries())
      .map(([region, count]) => ({
        region,
        count,
        percentage: totalViews ? Math.round((count / totalViews) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    // Country (India vs International)
    const indiaCount = visits.filter(
      (v) => (v.country && v.country.toLowerCase() === "india") || v.countryCode === "IN",
    ).length;
    const intlCount = totalViews - indiaCount;
    const indiaPct = totalViews ? Math.round((indiaCount / totalViews) * 100) : 100;
    const intlPct = totalViews ? Math.round((intlCount / totalViews) * 100) : 0;

    // Traffic Sources
    const sourceMap = new Map<string, number>();
    visits.forEach((v) => {
      const src = v.referrerSource || "Direct";
      sourceMap.set(src, (sourceMap.get(src) || 0) + 1);
    });
    const topSources = Array.from(sourceMap.entries())
      .map(([source, count]) => ({
        source,
        count,
        percentage: totalViews ? Math.round((count / totalViews) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    // Funnel Specific Counts
    const funnelDiscovery = visits.filter((v) => v.path && v.path.startsWith("/discover")).length;
    const funnelPricing = visits.filter(
      (v) =>
        v.path &&
        (v.path.includes("/creator/plans") ||
          v.path.includes("/business/pricing") ||
          v.path.includes("pricing") ||
          v.path.includes("plans")),
    ).length;
    const funnelCreatorReg = visits.filter(
      (v) => v.path && (v.path.includes("/creator/register") || v.path.includes("/creator/signup")),
    ).length;
    const funnelBusinessReg = visits.filter(
      (v) => v.path && (v.path.includes("/business/signup") || v.path.includes("/business/register")),
    ).length;

    // Top Creators Viewed
    const creatorViewMap = new Map<string, { id: string; name: string; slug: string; count: number }>();
    visits.forEach((v) => {
      let cId = v.creatorId;
      let cName = v.creatorName;
      if (!cId && v.path && v.path.startsWith("/creators/")) {
        const rawSlug = (v.path.replace("/creators/", "").split("?")[0] || "").trim();
        if (rawSlug) {
          const matched = creators.find(
            (c) =>
              c.id.toLowerCase() === rawSlug.toLowerCase() ||
              c.displayName.toLowerCase() === rawSlug.toLowerCase() ||
              c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") === rawSlug.toLowerCase() ||
              getCreatorProfileSlug(c).toLowerCase() === rawSlug.toLowerCase(),
          );
          if (matched) {
            cId = matched.id;
            cName = matched.displayName || matched.name;
          } else {
            cId = rawSlug;
            cName = rawSlug;
          }
        }
      }

      if (cId) {
        const creatorObj = creators.find((c) => c.id === cId);
        const name = cName || creatorObj?.displayName || creatorObj?.name || cId;
        const slug = creatorObj ? getCreatorProfileSlug(creatorObj) : cId;
        const existing = creatorViewMap.get(cId) || { id: cId, name, slug, count: 0 };
        existing.count += 1;
        creatorViewMap.set(cId, existing);
      }
    });
    const topCreators = Array.from(creatorViewMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    // Top Pages
    const pageMap = new Map<string, number>();
    visits.forEach((v) => {
      const cleanPath = v.path.split("?")[0] || "/";
      pageMap.set(cleanPath, (pageMap.get(cleanPath) || 0) + 1);
    });
    const topPages = Array.from(pageMap.entries())
      .map(([path, count]) => ({
        path,
        count,
        percentage: totalViews ? Math.round((count / totalViews) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    // OS Breakdown
    const osMap = new Map<string, number>();
    visits.forEach((v) => {
      const os = v.os || "Other";
      osMap.set(os, (osMap.get(os) || 0) + 1);
    });
    const topOs = Array.from(osMap.entries())
      .map(([os, count]) => ({
        os,
        count,
        percentage: totalViews ? Math.round((count / totalViews) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    // Browser Breakdown
    const browserMap = new Map<string, number>();
    visits.forEach((v) => {
      const b = v.browser || "Other";
      browserMap.set(b, (browserMap.get(b) || 0) + 1);
    });
    const topBrowsers = Array.from(browserMap.entries())
      .map(([browser, count]) => ({
        browser,
        count,
        percentage: totalViews ? Math.round((count / totalViews) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      totalViews,
      uniqueVisitors,
      todayVisitsCount,
      yesterdayVisitsCount,
      dayTrendDiff,
      dayTrendPct,
      mobileCount,
      desktopCount,
      tabletCount,
      mobilePct,
      desktopPct,
      tabletPct,
      topCities,
      topRegions,
      indiaCount,
      intlCount,
      indiaPct,
      intlPct,
      topSources,
      topCreators,
      topPages,
      topOs,
      topBrowsers,
      funnelDiscovery,
      funnelPricing,
      funnelCreatorReg,
      funnelBusinessReg,
      topCityName: topCities[0]?.city || "No data yet",
      topSourceChannel: topSources[0]?.source || "Direct",
    };
  }, [visits, creators]);

  const filteredInquiries = useMemo(() => {
    let list = [...(contactInquiries || [])];
    if (inquiryTypeFilter !== "all") {
      list = list.filter((inq) => inq.contactType === inquiryTypeFilter);
    }
    const q = inquirySearch.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (inq) =>
          (inq.creatorName || "").toLowerCase().includes(q) ||
          (inq.businessName && inq.businessName.toLowerCase().includes(q)) ||
          (inq.city && inq.city.toLowerCase().includes(q)) ||
          (inq.region && inq.region.toLowerCase().includes(q))
      );
    }
    return list;
  }, [contactInquiries, inquiryTypeFilter, inquirySearch]);

  const inquiryStats = useMemo(() => {
    const list = contactInquiries || [];
    const total = list.length;
    const whatsappCount = list.filter((i) => i.contactType === "whatsapp").length;
    const phoneCount = list.filter((i) => i.contactType === "phone").length;
    const emailCount = list.filter((i) => i.contactType === "email").length;
    const unlockCount = list.filter((i) => i.contactType === "unlock_attempt").length;

    // Leaderboard: Top Inquired Creators
    const map = new Map<string, {
      creatorId: string;
      creatorName: string;
      total: number;
      whatsapp: number;
      phone: number;
      email: number;
      unlocks: number;
      lastInquiryAt: string;
    }>();

    list.forEach((inq) => {
      const key = inq.creatorId || inq.creatorName;
      const cur = map.get(key) || {
        creatorId: inq.creatorId,
        creatorName: inq.creatorName,
        total: 0,
        whatsapp: 0,
        phone: 0,
        email: 0,
        unlocks: 0,
        lastInquiryAt: inq.createdAt,
      };
      cur.total += 1;
      if (inq.contactType === "whatsapp") cur.whatsapp += 1;
      else if (inq.contactType === "phone") cur.phone += 1;
      else if (inq.contactType === "email") cur.email += 1;
      else if (inq.contactType === "unlock_attempt") cur.unlocks += 1;

      if (new Date(inq.createdAt).getTime() > new Date(cur.lastInquiryAt).getTime()) {
        cur.lastInquiryAt = inq.createdAt;
      }
      map.set(key, cur);
    });

    const topCreators = Array.from(map.values()).sort((a, b) => b.total - a.total);
    return {
      total,
      whatsappCount,
      phoneCount,
      emailCount,
      unlockCount,
      uniqueCreatorsCount: map.size,
      topCreators,
    };
  }, [contactInquiries]);

  const filteredCityDemand = useMemo(() => {
    let list = [...(cityDemand || [])];
    const q = demandSearch.trim().toLowerCase();
    if (q) {
      list = list.filter((d) => {
        const matchCity = (d.city || "").toLowerCase().includes(q) || (d.region || "").toLowerCase().includes(q);
        const matchCreator = (d.topCreators || []).some((c) => (c.creator_name || "").toLowerCase().includes(q));
        return matchCity || matchCreator;
      });
    }
    return list;
  }, [cityDemand, demandSearch]);

  const maxDemandCityViews = useMemo(() => {
    return (cityDemand || []).length > 0 ? Math.max(...cityDemand.map((d) => d.totalCreatorViews)) : 1;
  }, [cityDemand]);

  return (
    <div className="space-y-6">
      {/* ── TOP CONTROL BAR ── */}
      <Card className="p-4 bg-secondary/30 border border-border/80">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="relative flex size-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full size-2.5 bg-emerald-500"></span>
              </span>
              <h2 className="text-sm font-bold tracking-tight text-foreground flex items-center gap-2">
                <span>Traffic &amp; Visitor Footprint Engine</span>
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Live tracking of visitor cities, acquisition channels, popular creator profiles &amp; devices.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Range Toggle */}
            <div className="flex rounded-xl bg-background p-1 ring-1 ring-border text-xs">
              {(
                [
                  { id: "today", label: "Today" },
                  { id: "7d", label: "Last 7 Days" },
                  { id: "30d", label: "Last 30 Days" },
                  { id: "all", label: "All Time" },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  onClick={() => setRange(r.id)}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    range === r.id
                      ? "bg-foreground text-background shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            {/* Auto Refresh Toggle */}
            <button
              type="button"
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-all ${
                autoRefresh
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400"
                  : "bg-background border-border text-muted-foreground"
              }`}
              title="Auto refresh every 15 seconds"
            >
              <Radio className={`size-3.5 ${autoRefresh ? "animate-pulse" : ""}`} />
              <span>{autoRefresh ? "Live (15s)" : "Auto-refresh Off"}</span>
            </button>

            {/* Refresh Button */}
            <Button
              variant="outline"
              onClick={onRefresh}
              disabled={loading}
              className="px-3 py-2 text-xs flex items-center gap-1.5 bg-background hover:bg-secondary"
            >
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin text-saffrondeep" : ""}`} />
              <span>Refresh</span>
            </Button>
          </div>
        </div>
      </Card>

      {/* ── HERO KPI CARDS (6 METRICS) ── */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {/* Card 1: Total Views */}
        <Card className="p-4 bg-secondary/20 border border-border/70 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Page Views</span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-saffrontint text-saffrondeep">
              <BarChart3 className="size-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tracking-tight text-foreground">
            {stats.totalViews.toLocaleString()}
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground flex items-center gap-1">
            <Activity className="size-3 text-emerald-500" />
            <span>Recorded hits</span>
          </p>
        </Card>

        {/* Card 2: Unique Visitors */}
        <Card className="p-4 bg-secondary/20 border border-border/70 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Unique Visitors</span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <UserCheck className="size-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tracking-tight text-foreground">
            {stats.uniqueVisitors.toLocaleString()}
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Distinct people / sessions
          </p>
        </Card>

        {/* Card 3: Today's Live Traffic vs Yesterday */}
        <Card className="p-4 bg-secondary/20 border border-border/70 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Today's Traffic</span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Clock className="size-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tracking-tight text-foreground">
            {stats.todayVisitsCount.toLocaleString()}
          </div>
          <p className="mt-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
            <span>vs {stats.yesterdayVisitsCount} yesterday</span>
            {stats.dayTrendDiff >= 0
              ? ` (+${stats.dayTrendDiff}, +${stats.dayTrendPct}%)`
              : ` (${stats.dayTrendDiff}, ${stats.dayTrendPct}%)`}
          </p>
        </Card>

        {/* Card 4: Top City */}
        <Card className="p-4 bg-secondary/20 border border-border/70 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Top City Lead</span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-rose-500/10 text-rose-500">
              <MapPin className="size-4" />
            </div>
          </div>
          <div className="mt-2 text-lg font-bold tracking-tight text-foreground truncate" title={stats.topCityName}>
            {stats.topCityName}
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground truncate">
            {stats.topCities[0] ? `${stats.topCities[0].count} visits (${stats.topCities[0].percentage}%)` : "No visits"}
          </p>
        </Card>

        {/* Card 5: Top Channel */}
        <Card className="p-4 bg-secondary/20 border border-border/70 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Top Source</span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-500">
              <Share2 className="size-4" />
            </div>
          </div>
          <div className="mt-2 text-lg font-bold tracking-tight text-foreground truncate" title={stats.topSourceChannel}>
            {stats.topSourceChannel}
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground truncate">
            {stats.topSources[0] ? `${stats.topSources[0].percentage}% share` : "No referrals"}
          </p>
        </Card>

        {/* Card 6: Mobile Share */}
        <Card className="p-4 bg-secondary/20 border border-border/70 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Mobile Share</span>
            <div className="flex size-7 items-center justify-center rounded-lg bg-sky-500/10 text-sky-500">
              <Smartphone className="size-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tracking-tight text-foreground">
            {stats.mobilePct}%
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {stats.mobileCount} mob / {stats.desktopCount} desk
          </p>
        </Card>
      </div>

      {/* ── KEY CONVERSION FUNNEL STATS ── */}
      <Card className="p-4.5 bg-secondary/15 border border-border/80">
        <div className="flex items-center justify-between pb-3 border-b border-border/60">
          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-lg bg-saffrontint text-saffrondeep">
              <Sparkles className="size-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Key Discovery &amp; Conversion Funnel Views
              </h3>
              <p className="text-[11px] text-muted-foreground">Traffic across high-intent pages &amp; onboarding flows</p>
            </div>
          </div>
          <span className="text-xs text-muted-foreground">Intent Tracking</span>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="p-3 rounded-xl bg-background border border-border/60">
            <span className="text-[11px] font-semibold text-muted-foreground block">🔍 Search Directory (/discover)</span>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-xl font-bold font-mono text-foreground">{stats.funnelDiscovery}</span>
              <span className="text-[11px] text-muted-foreground">
                {stats.totalViews ? Math.round((stats.funnelDiscovery / stats.totalViews) * 100) : 0}% traffic
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-background border border-border/60">
            <span className="text-[11px] font-semibold text-muted-foreground block">💳 Plans &amp; Pricing (/plans)</span>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-xl font-bold font-mono text-foreground">{stats.funnelPricing}</span>
              <span className="text-[11px] text-muted-foreground">
                {stats.totalViews ? Math.round((stats.funnelPricing / stats.totalViews) * 100) : 0}% traffic
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-background border border-border/60">
            <span className="text-[11px] font-semibold text-muted-foreground block">✍️ Creator Signup (/register)</span>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-xl font-bold font-mono text-foreground">{stats.funnelCreatorReg}</span>
              <span className="text-[11px] text-muted-foreground">
                {stats.totalViews ? Math.round((stats.funnelCreatorReg / stats.totalViews) * 100) : 0}% traffic
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-background border border-border/60">
            <span className="text-[11px] font-semibold text-muted-foreground block">🏢 Business Signup (/business)</span>
            <div className="mt-1 flex items-baseline justify-between">
              <span className="text-xl font-bold font-mono text-foreground">{stats.funnelBusinessReg}</span>
              <span className="text-[11px] text-muted-foreground">
                {stats.totalViews ? Math.round((stats.funnelBusinessReg / stats.totalViews) * 100) : 0}% traffic
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* ── EMPTY STATE IF NO DATA YET ── */}
      {visits.length === 0 && !loading && (
        <Card className="p-8 text-center border-dashed border-2 border-border/80">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-saffrontint text-saffrondeep mb-3">
            <Activity className="size-6 animate-pulse" />
          </div>
          <h3 className="text-base font-bold text-foreground">Waiting for First Visitor Footprints</h3>
          <p className="mt-1 text-xs text-muted-foreground max-w-md mx-auto">
            The tracking beacon is active across your site. When users or businesses visit from Instagram, WhatsApp, Google or direct links, their city footprints, visited creators, and referral channels will appear here automatically in real time!
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <Link
              to="/discover"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-foreground text-background text-xs font-semibold hover:bg-foreground/90 transition-all"
            >
              <span>Test Visit Discovery Page</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </Card>
      )}

      {/* ── MAIN ANALYTICS GRIDS ── */}
      {visits.length > 0 && (
        <div className="space-y-6">
          {/* Row 1: Geographic Footprints + Traffic Acquisition Channels */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Visitor Cities & State Breakdown */}
            <Card className="p-5 border border-border/80">
              <div className="flex items-center justify-between pb-3 border-b border-border/60">
                <div className="flex items-center gap-2">
                  <div className="flex size-7 items-center justify-center rounded-lg bg-rose-500/10 text-rose-500">
                    <MapPin className="size-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Top Visitor Cities &amp; Locations</h3>
                    <p className="text-[11px] text-muted-foreground">Geographic footprints of users browsing your platform</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 text-[11px] font-bold">
                    🇮🇳 India ({stats.indiaPct}%)
                  </span>
                  {stats.intlCount > 0 && (
                    <span className="rounded-full bg-secondary text-muted-foreground px-2 py-0.5 text-[11px] font-bold">
                      Global ({stats.intlPct}%)
                    </span>
                  )}
                </div>
              </div>

              {/* State Pills */}
              {stats.topRegions.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5 pt-1 pb-2 border-b border-border/40">
                  <span className="text-[11px] font-semibold text-muted-foreground self-center mr-1">Top States:</span>
                  {stats.topRegions.map((r) => (
                    <span
                      key={r.region}
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary text-[11px] font-medium text-foreground"
                    >
                      <span>{r.region}</span>
                      <strong className="text-muted-foreground font-mono">({r.count})</strong>
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-4 space-y-3">
                {stats.topCities.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">No city data logged yet.</p>
                ) : (
                  stats.topCities.map((item, idx) => (
                    <div key={`${item.city}-${item.region}-${idx}`} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[11px] font-bold text-muted-foreground w-5 shrink-0">
                            #{idx + 1}
                          </span>
                          <span className="font-semibold text-foreground truncate">
                            {item.city}
                          </span>
                          {item.region && (
                            <span className="text-[11px] text-muted-foreground truncate">
                              · {item.region}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 shrink-0 font-mono">
                          <span className="font-bold text-foreground">{item.count}</span>
                          <span className="text-[11px] text-muted-foreground w-10 text-right">
                            {item.percentage}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-primary to-saffrondeep transition-all duration-500"
                          style={{ width: `${Math.max(item.percentage, 4)}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>

            {/* Traffic Sources & Acquisition */}
            <Card className="p-5 border border-border/80">
              <div className="flex items-center justify-between pb-3 border-b border-border/60">
                <div className="flex items-center gap-2">
                  <div className="flex size-7 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-500">
                    <Share2 className="size-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Acquisition &amp; Traffic Sources</h3>
                    <p className="text-[11px] text-muted-foreground">Where your website visitors are arriving from</p>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-muted-foreground">
                  {stats.topSources.length} Channels
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {stats.topSources.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">No referral channels recorded.</p>
                ) : (
                  stats.topSources.map((item, idx) => {
                    const style = getSourceStyle(item.source);
                    return (
                      <div key={item.source} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-bold text-muted-foreground w-5 shrink-0">
                              #{idx + 1}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-bold border ${style.bg}`}
                            >
                              <span className={`size-1.5 rounded-full ${style.dot}`} />
                              {item.source}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 font-mono">
                            <span className="font-bold text-foreground">{item.count} visits</span>
                            <span className="text-[11px] text-muted-foreground w-10 text-right">
                              {item.percentage}%
                            </span>
                          </div>
                        </div>
                        <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${style.bar}`}
                            style={{ width: `${Math.max(item.percentage, 4)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Card>
          </div>

          {/* Row 2: Top Creators Viewed + Top Site Pages */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Top Creator Profiles Viewed */}
            <Card className="p-5 border border-border/80">
              <div className="flex items-center justify-between pb-3 border-b border-border/60">
                <div className="flex items-center gap-2">
                  <div className="flex size-7 items-center justify-center rounded-lg bg-tealdeep/10 text-tealdeep">
                    <User className="size-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Most Viewed Creator Profiles</h3>
                    <p className="text-[11px] text-muted-foreground">Profiles attracting the most business views &amp; clicks</p>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-muted-foreground">
                  {stats.topCreators.length} Creators
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                {stats.topCreators.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">
                    No creator profile visits recorded yet in this time frame.
                  </p>
                ) : (
                  stats.topCreators.map((item, idx) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-secondary/30 border border-border/50 hover:bg-secondary/60 transition-all"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-xs font-bold text-muted-foreground w-5 shrink-0">
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="font-semibold text-xs text-foreground truncate">
                            {item.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">
                            /creators/{item.slug}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <span className="font-mono text-xs font-bold text-foreground">
                            {item.count}
                          </span>
                          <span className="text-[10px] text-muted-foreground block">views</span>
                        </div>
                        <Link
                          to="/creators/$creatorId"
                          params={{ creatorId: item.slug }}
                          search={{ preview: true }}
                          target="_blank"
                          className="p-1.5 rounded-lg bg-background text-muted-foreground hover:text-foreground ring-1 ring-border shadow-xs"
                          title="View public creator profile"
                        >
                          <ExternalLink className="size-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>

            {/* Top Site Pages Visited */}
            <Card className="p-5 border border-border/80">
              <div className="flex items-center justify-between pb-3 border-b border-border/60">
                <div className="flex items-center gap-2">
                  <div className="flex size-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                    <Globe2 className="size-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Top Site Pages &amp; Sections</h3>
                    <p className="text-[11px] text-muted-foreground">Most popular discovery &amp; landing pages</p>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-muted-foreground">
                  {stats.topPages.length} Pages
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {stats.topPages.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">No page paths recorded yet.</p>
                ) : (
                  stats.topPages.map((item, idx) => (
                    <div key={item.path} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[11px] font-bold text-muted-foreground w-5 shrink-0">
                            #{idx + 1}
                          </span>
                          <span className="font-mono font-semibold text-foreground truncate">
                            {item.path}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 font-mono">
                          <span className="font-bold text-foreground">{item.count}</span>
                          <span className="text-[11px] text-muted-foreground w-10 text-right">
                            {item.percentage}%
                          </span>
                        </div>
                      </div>
                      <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                        <div
                          className="h-full rounded-full bg-primary transition-all duration-500"
                          style={{ width: `${Math.max(item.percentage, 4)}%` }}
                        />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

          {/* Row 3: Devices, OS & Browsers Tech Breakdown */}
          <div className="grid gap-6 md:grid-cols-3">
            {/* Device Type */}
            <Card className="p-4.5 border border-border/80">
              <div className="flex items-center gap-2 pb-3 border-b border-border/60">
                <Smartphone className="size-4 text-saffrondeep" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Device Breakdown</h3>
              </div>
              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Smartphone className="size-3.5" /> Mobile
                  </span>
                  <span className="font-mono font-bold text-foreground">
                    {stats.mobileCount} ({stats.mobilePct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                  <div className="h-full rounded-full bg-amber-500" style={{ width: `${stats.mobilePct}%` }} />
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Monitor className="size-3.5" /> Desktop
                  </span>
                  <span className="font-mono font-bold text-foreground">
                    {stats.desktopCount} ({stats.desktopPct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                  <div className="h-full rounded-full bg-sky-500" style={{ width: `${stats.desktopPct}%` }} />
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Tablet className="size-3.5" /> Tablet
                  </span>
                  <span className="font-mono font-bold text-foreground">
                    {stats.tabletCount} ({stats.tabletPct}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${stats.tabletPct}%` }} />
                </div>
              </div>
            </Card>

            {/* Operating Systems */}
            <Card className="p-4.5 border border-border/80">
              <div className="flex items-center gap-2 pb-3 border-b border-border/60">
                <Layers className="size-4 text-saffrondeep" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Operating Systems</h3>
              </div>
              <div className="mt-3 space-y-2">
                {stats.topOs.slice(0, 5).map((item) => (
                  <div key={item.os} className="flex items-center justify-between text-xs py-1 border-b border-border/30 last:border-0">
                    <span className="font-medium text-foreground">{item.os}</span>
                    <span className="font-mono text-muted-foreground font-semibold">
                      {item.count} ({item.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Browsers */}
            <Card className="p-4.5 border border-border/80">
              <div className="flex items-center gap-2 pb-3 border-b border-border/60">
                <Globe className="size-4 text-saffrondeep" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">Browsers &amp; In-App</h3>
              </div>
              <div className="mt-3 space-y-2">
                {stats.topBrowsers.slice(0, 5).map((item) => (
                  <div key={item.browser} className="flex items-center justify-between text-xs py-1 border-b border-border/30 last:border-0">
                    <span className="font-medium text-foreground">{item.browser}</span>
                    <span className="font-mono text-muted-foreground font-semibold">
                      {item.count} ({item.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Row 3.5: Permanent All-Time Visitor Places Directory */}
          <Card className="p-5 border border-border/80 shadow-xs">
            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-border/60">
              <div className="flex items-start gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-saffrontint text-saffrondeep shrink-0 mt-0.5">
                  <Globe2 className="size-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-foreground">
                      🗺️ All-Time Visitor Locations &amp; Places Directory
                    </h3>
                    <span className="rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2.5 py-0.5 text-[11px] font-bold">
                      Stored Forever
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Permanent geographic footprints of every city, state, and region your visitors arrived from.
                  </p>
                </div>
              </div>

              {/* Scope Selector (All Time / 30d / 7d / today) */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="flex rounded-xl bg-background p-1 ring-1 ring-border text-xs">
                  {(
                    [
                      { id: "all", label: "All Time (Forever)" },
                      { id: "30d", label: "30 Days" },
                      { id: "7d", label: "7 Days" },
                      { id: "today", label: "Today" },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setPlacesScope(s.id)}
                      className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                        placesScope === s.id
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                {/* Export CSV button */}
                <Button
                  variant="outline"
                  onClick={handleExportPlacesCsv}
                  disabled={loadingPlaces || filteredPlaces.length === 0}
                  className="px-3 py-1.5 text-xs flex items-center gap-1.5 bg-background hover:bg-secondary"
                  title="Export places to CSV"
                >
                  <Download className="size-3.5" />
                  <span>Export CSV</span>
                </Button>
              </div>
            </div>

            {/* Metrics Overview Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4 p-3 rounded-xl bg-secondary/30 border border-border/40 text-xs">
              <div>
                <span className="text-muted-foreground block text-[11px] font-medium uppercase tracking-wider">Total Locations</span>
                <span className="font-mono text-base font-bold text-foreground mt-0.5 block">
                  {visitorPlaces.length} <span className="text-xs font-normal text-muted-foreground">cities/regions</span>
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px] font-medium uppercase tracking-wider">Total Recorded Pageviews</span>
                <span className="font-mono text-base font-bold text-saffrondeep mt-0.5 block">
                  {totalPlacesVisits.toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px] font-medium uppercase tracking-wider">Unique Visitor Footprints</span>
                <span className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                  {visitorPlaces.reduce((sum, p) => sum + p.uniqueVisitors, 0).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px] font-medium uppercase tracking-wider">Active Search Matches</span>
                <span className="font-mono text-base font-bold text-foreground mt-0.5 block">
                  {filteredPlaces.length} <span className="text-xs font-normal text-muted-foreground">places</span>
                </span>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3">
              {/* Search Box */}
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search city, state, or country..."
                  value={placesSearch}
                  onChange={(e) => setPlacesSearch(e.target.value)}
                  className="w-full pl-8.5 pr-8 py-1.5 text-xs rounded-xl bg-background border border-border/80 focus:outline-hidden focus:ring-2 focus:ring-primary/40 text-foreground"
                />
                {placesSearch && (
                  <button
                    onClick={() => setPlacesSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>

              {/* Filters & Sorting */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Country filter pills */}
                <div className="flex rounded-lg bg-background p-0.5 ring-1 ring-border text-xs">
                  <button
                    type="button"
                    onClick={() => setCountryFilter("all")}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                      countryFilter === "all" ? "bg-secondary text-foreground font-bold" : "text-muted-foreground"
                    }`}
                  >
                    All ({visitorPlaces.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCountryFilter("IN")}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                      countryFilter === "IN" ? "bg-secondary text-foreground font-bold" : "text-muted-foreground"
                    }`}
                  >
                    🇮🇳 India ({visitorPlaces.filter((p) => p.countryCode === "IN" || p.country.toLowerCase() === "india").length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCountryFilter("global")}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                      countryFilter === "global" ? "bg-secondary text-foreground font-bold" : "text-muted-foreground"
                    }`}
                  >
                    🌐 Global ({visitorPlaces.filter((p) => p.countryCode !== "IN" && p.country.toLowerCase() !== "india").length})
                  </button>
                </div>

                {/* Sort selector */}
                <select
                  value={placesSort}
                  onChange={(e) => setPlacesSort(e.target.value as any)}
                  className="px-2.5 py-1.5 text-xs rounded-lg bg-background border border-border/80 text-foreground font-medium"
                >
                  <option value="visits">Sort: Most Pageviews</option>
                  <option value="unique">Sort: Most Unique Visitors</option>
                  <option value="recent">Sort: Most Recent Visit</option>
                  <option value="alpha">Sort: City Name (A–Z)</option>
                </select>
              </div>
            </div>

            {/* Places Table */}
            <div className="overflow-x-auto rounded-xl border border-border/60">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-secondary/50 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground border-b border-border/60">
                    <th className="py-2.5 px-3 w-12 text-center">#</th>
                    <th className="py-2.5 px-3">City &amp; Region</th>
                    <th className="py-2.5 px-3">Country</th>
                    <th className="py-2.5 px-3">Pageviews</th>
                    <th className="py-2.5 px-3">Unique Visitors</th>
                    <th className="py-2.5 px-3 hidden md:table-cell">First Seen</th>
                    <th className="py-2.5 px-3">Last Active</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {loadingPlaces ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-muted-foreground">
                        <Loader2 className="size-5 animate-spin mx-auto mb-2 text-saffrondeep" />
                        Loading visitor places...
                      </td>
                    </tr>
                  ) : filteredPlaces.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-muted-foreground">
                        No visitor locations matching your filter.
                      </td>
                    </tr>
                  ) : (
                    (showAllPlaces ? filteredPlaces : filteredPlaces.slice(0, 15)).map((place, idx) => {
                      const flag = getCountryFlag(place.countryCode, place.country);
                      const barPct = maxCityVisits ? Math.round((place.totalVisits / maxCityVisits) * 100) : 0;
                      const isSelected = selectedCityFilter === place.city;

                      return (
                        <tr
                          key={`${place.city}-${place.region}-${idx}`}
                          className={`hover:bg-secondary/30 transition-colors ${
                            isSelected ? "bg-saffrontint font-semibold" : ""
                          }`}
                        >
                          <td className="py-2.5 px-3 font-mono text-[11px] text-muted-foreground text-center font-bold">
                            #{idx + 1}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-1.5 font-bold text-foreground">
                              <span>{place.city}</span>
                            </div>
                            {place.region && place.region !== "Unknown Region" && (
                              <span className="text-[11px] text-muted-foreground block font-normal">
                                {place.region}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-secondary text-[11px] font-medium text-foreground">
                              <span>{flag}</span>
                              <span className="truncate max-w-[100px]">{place.country}</span>
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-mono">
                            <div className="font-bold text-foreground">{place.totalVisits.toLocaleString()}</div>
                            <div className="h-1.5 w-24 rounded-full bg-secondary overflow-hidden mt-1">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-primary to-saffrondeep"
                                style={{ width: `${Math.max(barPct, 6)}%` }}
                              />
                            </div>
                          </td>
                          <td className="py-2.5 px-3 font-mono text-foreground font-semibold">
                            {place.uniqueVisitors.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-3 text-[11px] text-muted-foreground hidden md:table-cell">
                            {formatPlaceDate(place.firstSeen)}
                          </td>
                          <td className="py-2.5 px-3 text-[11px] text-muted-foreground font-mono">
                            {formatPlaceDateTime(place.lastSeen)}
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCityFilter(isSelected ? null : place.city);
                              }}
                              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                                isSelected
                                  ? "bg-primary text-primary-foreground shadow-xs"
                                  : "bg-secondary text-muted-foreground hover:text-foreground hover:bg-secondary/80"
                              }`}
                              title={`Filter activity feed for ${place.city}`}
                            >
                              {isSelected ? "Clear Filter" : "Filter Feed"}
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Expand / Collapse toggle if more than 15 places */}
            {filteredPlaces.length > 15 && (
              <div className="mt-3 text-center">
                <Button
                  variant="outline"
                  onClick={() => setShowAllPlaces(!showAllPlaces)}
                  className="px-4 py-1.5 text-xs font-semibold bg-background hover:bg-secondary"
                >
                  {showAllPlaces ? "Show Top 15 Locations" : `View All ${filteredPlaces.length} Locations`}
                </Button>
              </div>
            )}
          </Card>

          {/* ── FEATURE 3: BRAND INQUIRIES & CONTACT REVEALS TRACKER ── */}
          <Card className="p-5 border border-border/80 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-border/60">
              <div className="flex items-start gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-tealdeep/15 text-tealdeep border border-tealdeep/20 shrink-0">
                  <PhoneCall className="size-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-foreground">
                      📞 Brand Inquiries & Contact Reveals Tracker
                    </h3>
                    <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                      High Commercial Intent Leads
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Real-time log of business clicks on creator WhatsApp, Phone, Email, and Unlock Contact attempts
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => exportInquiriesToCsv(filteredInquiries)}
                  disabled={loadingInquiries || filteredInquiries.length === 0}
                  className="px-3 py-1.5 text-xs flex items-center gap-1.5 bg-background hover:bg-secondary"
                  title="Export brand inquiries to CSV"
                >
                  <Download className="size-3.5" />
                  <span>Export Leads CSV</span>
                </Button>
              </div>
            </div>

            {/* Metrics Overview Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 my-4 p-3 rounded-xl bg-secondary/30 border border-border/40 text-xs">
              <div>
                <span className="text-muted-foreground block text-[11px] font-medium uppercase tracking-wider">Total Leads Logged</span>
                <span className="font-mono text-base font-bold text-foreground mt-0.5 block">
                  {inquiryStats.total.toLocaleString()} <span className="text-xs font-normal text-muted-foreground">clicks</span>
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px] font-medium uppercase tracking-wider">WhatsApp Inquiries</span>
                <span className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                  {inquiryStats.whatsappCount.toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px] font-medium uppercase tracking-wider">Direct Calls</span>
                <span className="font-mono text-base font-bold text-sky-600 dark:text-sky-400 mt-0.5 block">
                  {inquiryStats.phoneCount.toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px] font-medium uppercase tracking-wider">Email Pitches</span>
                <span className="font-mono text-base font-bold text-purple-600 dark:text-purple-400 mt-0.5 block">
                  {inquiryStats.emailCount.toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px] font-medium uppercase tracking-wider">Unlock Attempts</span>
                <span className="font-mono text-base font-bold text-amber-600 dark:text-amber-400 mt-0.5 block">
                  {inquiryStats.unlockCount.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Inquiries Content: Two Columns (Leaderboard + Stream) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mt-2">
              {/* Left Column: Top Inquired Creators Leaderboard (5 cols) */}
              <div className="lg:col-span-5 rounded-xl border border-border/70 p-4 bg-background/50 flex flex-col">
                <div className="flex items-center justify-between pb-3 border-b border-border/50">
                  <div className="flex items-center gap-2">
                    <Flame className="size-4 text-saffrondeep" />
                    <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">
                      Most Inquired Creators
                    </h4>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    {inquiryStats.uniqueCreatorsCount} creators
                  </span>
                </div>

                <div className="divide-y divide-border/40 overflow-y-auto max-h-[360px] mt-2 pr-1">
                  {loadingInquiries ? (
                    <div className="py-8 text-center text-xs text-muted-foreground">
                      <Loader2 className="size-4 animate-spin mx-auto mb-2 text-saffrondeep" />
                      Loading leaderboard...
                    </div>
                  ) : inquiryStats.topCreators.length === 0 ? (
                    <div className="py-8 text-center text-xs text-muted-foreground">
                      No contact reveals recorded yet.
                    </div>
                  ) : (
                    inquiryStats.topCreators.slice(0, 10).map((c, idx) => (
                      <div key={c.creatorId || idx} className="py-2.5 flex items-center justify-between gap-2 hover:bg-secondary/20 rounded-lg px-1.5 transition-colors">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={`size-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                            idx === 0
                              ? "bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                              : idx === 1
                              ? "bg-slate-500/20 text-slate-600 dark:text-slate-300 border border-slate-500/30"
                              : idx === 2
                              ? "bg-amber-700/20 text-amber-700 dark:text-amber-500 border border-amber-700/30"
                              : "text-muted-foreground bg-secondary"
                          }`}>
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <Link
                              to={`/creators/${c.creatorId}` as any}
                              target="_blank"
                              className="text-xs font-bold text-foreground hover:text-saffrondeep truncate block hover:underline"
                            >
                              {c.creatorName}
                            </Link>
                            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mt-0.5">
                              {c.whatsapp > 0 && <span className="text-emerald-600 dark:text-emerald-400 font-medium">WA: {c.whatsapp}</span>}
                              {c.phone > 0 && <span>· Call: {c.phone}</span>}
                              {c.email > 0 && <span>· Email: {c.email}</span>}
                              {c.unlocks > 0 && <span>· Unlock: {c.unlocks}</span>}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="font-mono text-xs font-bold text-saffrondeep block">
                            {c.total}
                          </span>
                          <span className="text-[10px] text-muted-foreground block">
                            leads
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Right Column: Live Inquiry Stream with Filters (7 cols) */}
              <div className="lg:col-span-7 rounded-xl border border-border/70 p-4 bg-background/50 flex flex-col">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/50">
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
                    <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">
                      Recent Inquiries & Contact Clicks
                    </h4>
                  </div>

                  {/* Filter Pills */}
                  <div className="flex flex-wrap items-center gap-1">
                    {(["all", "whatsapp", "phone", "email", "unlock_attempt"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setInquiryTypeFilter(t)}
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold transition-all ${
                          inquiryTypeFilter === t
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {t === "all" ? "All" : t === "whatsapp" ? "WhatsApp" : t === "phone" ? "Call" : t === "email" ? "Email" : "Unlock"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Search Box */}
                <div className="my-2.5 relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search by creator, brand name, or city..."
                    value={inquirySearch}
                    onChange={(e) => setInquirySearch(e.target.value)}
                    className="w-full pl-7 pr-3 py-1 text-xs rounded-lg bg-background border border-border/70 focus:outline-hidden focus:ring-1 focus:ring-primary text-foreground"
                  />
                </div>

                <div className="divide-y divide-border/40 overflow-y-auto max-h-[310px] pr-1">
                  {loadingInquiries ? (
                    <div className="py-8 text-center text-xs text-muted-foreground">
                      <Loader2 className="size-4 animate-spin mx-auto mb-2 text-saffrondeep" />
                      Loading recent inquiries...
                    </div>
                  ) : filteredInquiries.length === 0 ? (
                    <div className="py-8 text-center text-xs text-muted-foreground">
                      No inquiries match your current filters.
                    </div>
                  ) : (
                    (showAllInquiries ? filteredInquiries : filteredInquiries.slice(0, 15)).map((inq) => {
                      const flag = getCountryFlag(inq.countryCode, inq.country);
                      const isWa = inq.contactType === "whatsapp";
                      const isPhone = inq.contactType === "phone";
                      const isEmail = inq.contactType === "email";

                      return (
                        <div key={inq.id} className="py-2.5 flex items-start justify-between gap-3 text-xs hover:bg-secondary/20 rounded-lg px-1.5 transition-colors">
                          <div className="flex items-start gap-2.5 min-w-0">
                            <span className={`mt-0.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border shrink-0 ${
                              isWa
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                                : isPhone
                                ? "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30"
                                : isEmail
                                ? "bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30"
                                : "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30"
                            }`}>
                              {isWa ? "WhatsApp" : isPhone ? "Phone Call" : isEmail ? "Email" : "Unlock Attempt"}
                            </span>

                            <div className="min-w-0">
                              <p className="font-semibold text-foreground text-xs truncate">
                                <span>Inquiry for </span>
                                <Link
                                  to={`/creators/${inq.creatorId}` as any}
                                  target="_blank"
                                  className="text-saffrondeep hover:underline font-bold"
                                >
                                  {inq.creatorName}
                                </Link>
                              </p>
                              <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <span className="font-medium text-foreground/80">
                                  {inq.businessName || "Anonymous Business Visitor"}
                                </span>
                                <span>·</span>
                                <span>{flag} {inq.city || "Unknown City"}</span>
                                {inq.deviceType && (
                                  <>
                                    <span>·</span>
                                    <span className="text-[10px] bg-secondary px-1.5 py-0.5 rounded font-mono">{inq.deviceType}</span>
                                  </>
                                )}
                              </p>
                            </div>
                          </div>

                          <span className="text-[10px] text-muted-foreground font-mono shrink-0 whitespace-nowrap" title={inq.createdAt}>
                            {formatTimeAgo(inq.createdAt)}
                          </span>
                        </div>
                      );
                    })
                  )}
                </div>

                {filteredInquiries.length > 15 && (
                  <div className="mt-2 text-center pt-2 border-t border-border/40">
                    <button
                      type="button"
                      onClick={() => setShowAllInquiries(!showAllInquiries)}
                      className="text-xs text-saffrondeep font-semibold hover:underline"
                    >
                      {showAllInquiries ? "Show Latest 15 Leads" : `View All ${filteredInquiries.length} Leads`}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* ── FEATURE 4: CITY-TO-CREATOR DISCOVERY BREAKDOWN (HEATMAP) ── */}
          <Card className="p-5 border border-border/80 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border/60">
              <div className="flex items-start gap-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-saffrontint text-saffrondeep border border-primary/20 shrink-0">
                  <Target className="size-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-bold text-foreground">
                      🎯 City-to-Creator Discovery Demand Heatmap
                    </h3>
                    <span className="rounded-full bg-saffrondeep/10 px-2.5 py-0.5 text-[11px] font-bold text-saffrondeep border border-saffrondeep/20">
                      Discovery Intelligence
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Breakdown showing which creators are capturing user demand & views in specific cities
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  onClick={() => exportCityDemandToCsv(filteredCityDemand)}
                  disabled={loadingCityDemand || filteredCityDemand.length === 0}
                  className="px-3 py-1.5 text-xs flex items-center gap-1.5 bg-background hover:bg-secondary"
                  title="Export city demand breakdown to CSV"
                >
                  <Download className="size-3.5" />
                  <span>Export Demand CSV</span>
                </Button>
              </div>
            </div>

            {/* Metrics Overview Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4 p-3 rounded-xl bg-secondary/30 border border-border/40 text-xs">
              <div>
                <span className="text-muted-foreground block text-[11px] font-medium uppercase tracking-wider">Cities with Demand</span>
                <span className="font-mono text-base font-bold text-foreground mt-0.5 block">
                  {cityDemand.length} <span className="text-xs font-normal text-muted-foreground">cities</span>
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px] font-medium uppercase tracking-wider">Total Creator Pageviews</span>
                <span className="font-mono text-base font-bold text-saffrondeep mt-0.5 block">
                  {cityDemand.reduce((sum, d) => sum + d.totalCreatorViews, 0).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px] font-medium uppercase tracking-wider">Top Demand Hub</span>
                <span className="font-mono text-base font-bold text-foreground mt-0.5 block">
                  {cityDemand[0]?.city || "N/A"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[11px] font-medium uppercase tracking-wider">Active Search Matches</span>
                <span className="font-mono text-base font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                  {filteredCityDemand.length} <span className="text-xs font-normal text-muted-foreground">locations</span>
                </span>
              </div>
            </div>

            {/* Search Filter */}
            <div className="flex items-center justify-between gap-3 pb-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Filter by city, state, or creator name..."
                  value={demandSearch}
                  onChange={(e) => setDemandSearch(e.target.value)}
                  className="w-full pl-8.5 pr-8 py-1.5 text-xs rounded-xl bg-background border border-border/80 focus:outline-hidden focus:ring-2 focus:ring-primary/40 text-foreground"
                />
                {demandSearch && (
                  <button
                    type="button"
                    onClick={() => setDemandSearch("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* City Demand Breakdown Table */}
            <div className="overflow-x-auto rounded-xl border border-border/80">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-secondary/60 text-muted-foreground font-semibold uppercase text-[10px] tracking-wider border-b border-border/80">
                  <tr>
                    <th className="py-2.5 px-3 text-center w-12">#</th>
                    <th className="py-2.5 px-3">Visitor City & Region</th>
                    <th className="py-2.5 px-3">Creator Profile Views</th>
                    <th className="py-2.5 px-3">Unique Creators Explored</th>
                    <th className="py-2.5 px-3">Top Discovered Creators from this City</th>
                    <th className="py-2.5 px-3 text-right">Latest Discovery</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {loadingCityDemand ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground">
                        <Loader2 className="size-5 animate-spin mx-auto mb-2 text-saffrondeep" />
                        Loading city demand breakdown...
                      </td>
                    </tr>
                  ) : filteredCityDemand.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground">
                        No city discovery records matching your search.
                      </td>
                    </tr>
                  ) : (
                    (showAllDemand ? filteredCityDemand : filteredCityDemand.slice(0, 15)).map((d, idx) => {
                      const flag = getCountryFlag(undefined, d.country);
                      const barPct = maxDemandCityViews ? Math.round((d.totalCreatorViews / maxDemandCityViews) * 100) : 0;

                      return (
                        <tr key={`${d.city}-${d.region}-${idx}`} className="hover:bg-secondary/30 transition-colors">
                          <td className="py-3 px-3 font-mono text-[11px] text-muted-foreground text-center font-bold">
                            #{idx + 1}
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-1.5 font-bold text-foreground">
                              <span>{flag}</span>
                              <span>{d.city}</span>
                            </div>
                            {d.region && d.region !== "Unknown Region" && (
                              <span className="text-[11px] text-muted-foreground block">
                                {d.region}, {d.country}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-saffrondeep text-sm">
                                {d.totalCreatorViews}
                              </span>
                              <span className="text-[11px] text-muted-foreground">views</span>
                            </div>
                            <div className="mt-1 h-1.5 w-24 rounded-full bg-secondary overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-primary to-tealdeep"
                                style={{ width: `${Math.max(barPct, 8)}%` }}
                              />
                            </div>
                          </td>
                          <td className="py-3 px-3 font-mono text-foreground font-semibold">
                            {d.uniqueCreatorsViewed} creators
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex flex-wrap items-center gap-1.5 max-w-md">
                              {(d.topCreators || []).length === 0 ? (
                                <span className="text-muted-foreground text-[11px]">No creator data</span>
                              ) : (
                                (d.topCreators || []).map((tc, cIdx) => (
                                  <Link
                                    key={tc.creator_id || cIdx}
                                    to={`/creators/${tc.creator_id}` as any}
                                    target="_blank"
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-secondary/80 hover:bg-saffrontint hover:text-saffrondeep text-foreground text-[11px] font-medium border border-border/70 transition-colors"
                                    title={`${tc.creator_name}: ${tc.views} views from ${d.city}`}
                                  >
                                    <span className="font-bold">{tc.creator_name}</span>
                                    <span className="font-mono text-[10px] text-saffrondeep font-semibold">
                                      ({tc.views})
                                    </span>
                                  </Link>
                                ))
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-right text-[11px] text-muted-foreground font-mono" title={d.lastViewedAt}>
                            {d.lastViewedAt ? formatTimeAgo(d.lastViewedAt) : "—"}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {filteredCityDemand.length > 15 && (
              <div className="mt-3 text-center">
                <Button
                  variant="outline"
                  onClick={() => setShowAllDemand(!showAllDemand)}
                  className="px-4 py-1.5 text-xs font-semibold bg-background hover:bg-secondary"
                >
                  {showAllDemand ? "Show Top 15 Cities" : `View All ${filteredCityDemand.length} Cities`}
                </Button>
              </div>
            )}
          </Card>

          {/* Row 4: Live Real-time Activity Timeline Feed */}
          <Card className="p-5 border border-border/80">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/60">
              <div className="flex items-center gap-2">
                <div className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <Activity className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">⚡ Real-Time Live Activity Feed</h3>
                  <p className="text-[11px] text-muted-foreground">Live narrative stream of incoming visitors as they browse</p>
                </div>
              </div>
              <span className="text-xs text-muted-foreground">
                Showing latest <strong className="text-foreground">{Math.min(visits.length, 30)}</strong> visitor events
              </span>
            </div>

            {/* Filter banner if city filter is active */}
            {selectedCityFilter && (
              <div className="mt-3 mb-1 p-2.5 rounded-xl bg-saffrontint border border-primary/20 flex items-center justify-between text-xs">
                <span className="text-foreground font-semibold flex items-center gap-1.5">
                  <MapPin className="size-3.5 text-saffrondeep" />
                  Showing live activity filtered for: <strong className="text-saffrondeep">{selectedCityFilter}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedCityFilter(null)}
                  className="px-2 py-0.5 rounded-md bg-background text-foreground text-[11px] font-bold border border-border/80 hover:bg-secondary"
                >
                  ✕ Clear City Filter
                </button>
              </div>
            )}

            <div className="mt-4 space-y-2.5">
              {(selectedCityFilter
                ? visits.filter((v) => (v.city || "Unknown City") === selectedCityFilter)
                : visits
              ).slice(0, 30).map((v) => {
                const srcStyle = getSourceStyle(v.referrerSource);
                const isCreator = Boolean(v.creatorName || (v.path && v.path.startsWith("/creators/")));
                const isDiscover = v.path && v.path.startsWith("/discover");
                const isPlans = v.path && (v.path.includes("pricing") || v.path.includes("plans"));
                const isReg = v.path && (v.path.includes("/creator/register") || v.path.includes("/creator/signup"));
                const isBiz = v.path && (v.path.includes("/business/signup") || v.path.includes("/business/register"));
                const isHome = v.path === "/" || v.path === "";

                const actionText = isCreator
                  ? `viewed ${v.creatorName ? `${v.creatorName}'s profile` : "a creator profile"}`
                  : isDiscover
                  ? "searched the discovery directory"
                  : isPlans
                  ? "opened subscription pricing & plans"
                  : isReg
                  ? "opened creator registration form"
                  : isBiz
                  ? "opened business signup form"
                  : isHome
                  ? "landed on homepage"
                  : `visited ${v.path}`;

                return (
                  <div
                    key={v.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-xl bg-secondary/30 border border-border/50 hover:bg-secondary/60 transition-all text-xs overflow-hidden"
                  >
                    <div className="flex items-start sm:items-center gap-2.5 min-w-0 flex-1">
                      <span className="font-mono text-[11px] text-muted-foreground font-semibold shrink-0 min-w-[55px]">
                        {formatTimeAgo(v.createdAt)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-foreground break-words [overflow-wrap:anywhere] leading-relaxed">
                          Visitor from <strong className="text-foreground font-bold">{v.city || "Unknown City"}</strong>
                          {v.region && <span className="text-muted-foreground">, {v.region}</span>}{" "}
                          {isCreator ? (
                            <span className="text-foreground">
                              viewed {v.creatorName ? <strong className="font-semibold text-foreground">{v.creatorName}'s profile</strong> : "a creator profile"}
                            </span>
                          ) : isDiscover ? (
                            <span className="text-foreground">searched the discovery directory</span>
                          ) : isPlans ? (
                            <span className="text-foreground">opened subscription pricing &amp; plans</span>
                          ) : isReg ? (
                            <span className="text-foreground">opened creator registration form</span>
                          ) : isBiz ? (
                            <span className="text-foreground">opened business signup form</span>
                          ) : isHome ? (
                            <span className="text-foreground">landed on homepage</span>
                          ) : (
                            <span className="text-foreground inline-flex flex-wrap items-center gap-1">
                              visited{" "}
                              <code
                                className="rounded bg-background/80 px-1.5 py-0.5 font-mono text-[11px] text-foreground font-medium ring-1 ring-border/50 break-all max-w-full"
                                title={v.path}
                              >
                                {v.path && v.path.length > 60 ? `${v.path.slice(0, 60)}…` : v.path}
                              </code>
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 sm:self-center pl-16 sm:pl-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${srcStyle.bg} max-w-[160px] truncate`}
                        title={v.referrerSource}
                      >
                        <span className={`size-1.5 rounded-full ${srcStyle.dot} shrink-0`} />
                        <span className="truncate">{v.referrerSource}</span>
                      </span>
                      <span className="rounded-md bg-background px-2 py-0.5 text-[10px] font-medium text-muted-foreground ring-1 ring-border shrink-0">
                        {v.deviceType} · {v.os} · {v.browser}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Admin Dashboard
// ─────────────────────────────────────────────────────────────────────────────
function AdminDashboard() {
  const { adminUser, signOutAdmin } = useAdminState();
  const {
    creators,
    business,
    reports,
    removeReport,
    subscriptions,
    withdrawalRequests,
    setCreatorStatus,
    removeCreator,
    toggleFeatured,
    updateCreator,
    activateSubscription,
    startFreeTrial,
    refreshFromSupabase,
    updateSpecialReferralStatus,
    updateWithdrawalRequest,
  } = useAppState();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Analytics");
  // Sidebar states:
  // - sidebarVisible: true = visible (rail or expanded on desktop, open drawer on mobile); false = completely hidden (0px)
  // - sidebarExpanded: true = full width with text; false = partially collapsed icon rail (icons only)
  const [sidebarVisible, setSidebarVisible] = useState(() => {
    if (typeof window === "undefined") return true;
    if (window.innerWidth < 1024) return false;
    const saved = localStorage.getItem("cc_admin_sidebar_visible");
    return saved !== null ? saved === "true" : true;
  });

  const [sidebarExpanded, setSidebarExpanded] = useState(() => {
    if (typeof window === "undefined") return true;
    const saved = localStorage.getItem("cc_admin_sidebar_expanded");
    return saved !== null ? saved === "true" : true;
  });

  // Listen for custom event from navbar hamburger button
  useEffect(() => {
    const handleToggle = () => {
      setSidebarVisible((prev) => {
        const next = !prev;
        try {
          localStorage.setItem("cc_admin_sidebar_visible", String(next));
        } catch {}
        return next;
      });
    };
    window.addEventListener("toggle-admin-sidebar", handleToggle);
    return () => window.removeEventListener("toggle-admin-sidebar", handleToggle);
  }, []);

  // Close sidebar on ESC key if on mobile / drawer overlay
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && window.innerWidth < 1024 && sidebarVisible) {
        setSidebarVisible(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sidebarVisible]);

  // Special Referrals Admin State
  const [specialSubTab, setSpecialSubTab] = useState<"withdrawals" | "applications">("withdrawals");
  const [withdrawalFilter, setWithdrawalFilter] = useState<"all" | "pending" | "paid" | "rejected">("all");
  const [appFilter, setAppFilter] = useState<"all" | "pending" | "active" | "rejected" | "closed">("all");
  const [specialSearch, setSpecialSearch] = useState("");

  // Modals for Special Referrals Admin
  const [payingWithdrawal, setPayingWithdrawal] = useState<ReferralWithdrawalRequest | null>(null);
  const [payoutUtrInput, setPayoutUtrInput] = useState("");
  const [rejectingWithdrawal, setRejectingWithdrawal] = useState<ReferralWithdrawalRequest | null>(null);
  const [rejectWithdrawalReason, setRejectWithdrawalReason] = useState("");
  const [rejectingAppCreatorId, setRejectingAppCreatorId] = useState<string | null>(null);
  const [rejectAppReason, setRejectAppReason] = useState("");
  const [specialActionLoading, setSpecialActionLoading] = useState(false);
  const [specialFeedback, setSpecialFeedback] = useState<{
    id: string;
    msg: string;
    type: "success" | "error";
  } | null>(null);

  // Analytics state
  const [analyticsRange, setAnalyticsRange] = useState<"today" | "7d" | "30d" | "all">("7d");
  const [visits, setVisits] = useState<WebsiteVisit[]>([]);
  const [loadingVisits, setLoadingVisits] = useState(false);
  const [liveAutoRefresh, setLiveAutoRefresh] = useState(true);
  const [visitorPlaces, setVisitorPlaces] = useState<VisitorPlaceSummary[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(false);
  const [placesScope, setPlacesScope] = useState<"all" | "30d" | "7d" | "today">("all");

  // Contact Inquiries State
  const [contactInquiries, setContactInquiries] = useState<ContactInquiryRecord[]>([]);
  const [loadingInquiries, setLoadingInquiries] = useState(false);

  // City-to-Creator Demand State
  const [cityDemand, setCityDemand] = useState<CityCreatorDemand[]>([]);
  const [loadingCityDemand, setLoadingCityDemand] = useState(false);

  const loadAnalytics = async (range = analyticsRange, scope = placesScope) => {
    setLoadingVisits(true);
    setLoadingPlaces(true);
    setLoadingInquiries(true);
    setLoadingCityDemand(true);
    try {
      const [visitData, placesData, inquiriesData, demandData] = await Promise.all([
        supabaseDb.fetchWebsiteVisits(range, 1000),
        supabaseDb.fetchVisitorPlaces(scope),
        supabaseDb.fetchContactInquiries(250),
        supabaseDb.fetchCityDemandBreakdown(50),
      ]);
      setVisits(visitData);
      setVisitorPlaces(placesData);
      setContactInquiries(inquiriesData);
      setCityDemand(demandData);
    } catch {
      // ignore
    } finally {
      setLoadingVisits(false);
      setLoadingPlaces(false);
      setLoadingInquiries(false);
      setLoadingCityDemand(false);
    }
  };

  useEffect(() => {
    refreshFromSupabase(true);
  }, [tab]);

  useEffect(() => {
    if (tab === "Analytics") {
      loadAnalytics(analyticsRange, placesScope);
    }
  }, [tab, analyticsRange]);

  useEffect(() => {
    if (tab === "Analytics") {
      setLoadingPlaces(true);
      supabaseDb.fetchVisitorPlaces(placesScope).then((data) => {
        setVisitorPlaces(data);
        setLoadingPlaces(false);
      });
    }
  }, [tab, placesScope]);

  // Live polling every 15s if auto refresh is enabled and Analytics tab is active
  useEffect(() => {
    if (tab !== "Analytics" || !liveAutoRefresh) return;
    const interval = setInterval(() => {
      supabaseDb.fetchWebsiteVisits(analyticsRange, 1000).then((data) => {
        setVisits(data);
      });
      supabaseDb.fetchContactInquiries(250).then((data) => {
        setContactInquiries(data);
      });
    }, 15000);
    return () => clearInterval(interval);
  }, [tab, liveAutoRefresh, analyticsRange]);

  // Creator search & filter state
  const [editingCreator, setEditingCreator] = useState<Creator | null>(null);
  const [creatorSearch, setCreatorSearch] = useState("");
  const [creatorStatusFilter, setCreatorStatusFilter] = useState<string>("All");
  const [creatorCategoryFilter, setCreatorCategoryFilter] = useState<string>("All");
  const [creatorFunnelFilter, setCreatorFunnelFilter] = useState<
    "all" | "paid" | "promo100" | "trial" | "draft" | "expired" | "inactive"
  >("all");
  const [actionFeedback, setActionFeedback] = useState<{ id: string; msg: string; type: "success" | "error" } | null>(null);
  const [expiringWindow, setExpiringWindow] = useState<"48h" | "7d" | "30d">("48h");
  const [sendingReminderId, setSendingReminderId] = useState<string | null>(null);
  const [reminderSentMap, setReminderSentMap] = useState<Record<string, boolean>>({});
  const [showRenewalWatch, setShowRenewalWatch] = useState(false);

  const filteredCreators = useMemo(() => {
    const now = Date.now();
    return creators.filter((c) => {
      const q = creatorSearch.toLowerCase().trim();
      if (q) {
        const matchName = c.name?.toLowerCase().includes(q);
        const matchDisplay = c.displayName?.toLowerCase().includes(q);
        const matchInsta = c.instagram?.toLowerCase().includes(q);
        const matchCity = c.city?.toLowerCase().includes(q);
        const matchLocality = c.locality?.toLowerCase().includes(q);
        const matchPhone = c.contact?.phone?.toLowerCase().includes(q);
        const matchEmail = c.contact?.email?.toLowerCase().includes(q);
        if (!matchName && !matchDisplay && !matchInsta && !matchCity && !matchLocality && !matchPhone && !matchEmail) {
          return false;
        }
      }

      const isDraft = c.status === "Draft";
      const creatorSubs = subscriptions.filter((s) => s.creatorId === c.id);
      const hasRealPaidSub = creatorSubs.some(
        (s) =>
          !s.isTrial &&
          s.planId !== "trial-3d" &&
          (s.price ?? 0) > 0 &&
          (s.expiresAt ? new Date(s.expiresAt).getTime() > now : s.status === "active" || s.isQueued),
      );
      const hasPromo100Sub = !hasRealPaidSub && creatorSubs.some(
        (s) =>
          !s.isTrial &&
          s.planId !== "trial-3d" &&
          (s.price === 0 || s.price == null) &&
          (s.expiresAt ? new Date(s.expiresAt).getTime() > now : s.status === "active" || s.isQueued),
      );

      let latestSubExpTime = 0;
      for (const s of creatorSubs) {
        if (s.expiresAt) {
          const t = new Date(s.expiresAt).getTime();
          if (t > latestSubExpTime) latestSubExpTime = t;
        }
      }
      const creatorExplicitExpTime = c.subscriptionExpiresAt ? new Date(c.subscriptionExpiresAt).getTime() : 0;
      const expTime = Math.max(creatorExplicitExpTime, latestSubExpTime);
      const hasValidPlan = expTime > now;
      const isExpired = !isDraft && !hasValidPlan && (c.status === "Expired" || (expTime > 0 && expTime <= now));
      const isTrial =
        !isDraft &&
        !hasRealPaidSub &&
        !hasPromo100Sub &&
        !isExpired &&
        ((Boolean(c.trialStartedAt) && expTime > now) ||
          creatorSubs.some((s) => (s.isTrial || s.planId === "trial-3d") && (s.expiresAt ? new Date(s.expiresAt).getTime() > now : true)));
      const isInactive = c.status === "Inactive" || c.status === "Suspended";

      if (creatorFunnelFilter === "paid" && !hasRealPaidSub) return false;
      if (creatorFunnelFilter === "promo100" && !hasPromo100Sub) return false;
      if (creatorFunnelFilter === "trial" && !isTrial) return false;
      if (creatorFunnelFilter === "draft" && !isDraft) return false;
      if (creatorFunnelFilter === "expired" && !isExpired) return false;
      if (creatorFunnelFilter === "inactive" && !isInactive) return false;

      if (creatorStatusFilter !== "All" && c.status !== creatorStatusFilter) return false;
      if (creatorCategoryFilter !== "All" && !c.categories?.includes(creatorCategoryFilter)) return false;

      return true;
    });
  }, [creators, creatorSearch, creatorFunnelFilter, creatorStatusFilter, creatorCategoryFilter, subscriptions]);

  // Subscriptions tab state
  const [subSearch, setSubSearch] = useState("");
  const [subFilter, setSubFilter] = useState<"all" | "paid" | "promo100" | "trial" | "active" | "queued" | "expired">("all");

  // Businesses tab state
  const [businessAccounts, setBusinessAccounts] = useState<BusinessAccount[]>([]);
  const [loadingBusinesses, setLoadingBusinesses] = useState(false);
  const [businessSearch, setBusinessSearch] = useState("");
  const [copiedContact, setCopiedContact] = useState<string | null>(null);

  const loadBusinesses = async () => {
    setLoadingBusinesses(true);
    try {
      const data = await supabaseDb.fetchAllBusinesses();
      setBusinessAccounts(data);
    } catch {
      // ignore
    } finally {
      setLoadingBusinesses(false);
    }
  };

  useEffect(() => {
    loadBusinesses();
  }, []);

  useEffect(() => {
    if (tab === "Businesses") {
      loadBusinesses();
    }
  }, [tab]);

  const handleCopyBusinessInfo = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedContact(`${label}-${text}`);
    setTimeout(() => setCopiedContact(null), 2000);
  };

  const filteredBusinesses = useMemo(() => {
    if (!businessSearch.trim()) return businessAccounts;
    const q = businessSearch.toLowerCase().trim();
    return businessAccounts.filter((b) => {
      return (
        b.name?.toLowerCase().includes(q) ||
        b.businessName?.toLowerCase().includes(q) ||
        b.mobile?.toLowerCase().includes(q) ||
        b.email?.toLowerCase().includes(q)
      );
    });
  }, [businessAccounts, businessSearch]);

  const clearActionFeedback = () => {
    setTimeout(() => setActionFeedback(null), 3500);
  };

  // Funnel Quick Actions
  const handleGrantTrial = async (creatorOrId: Creator | string) => {
    const creator = typeof creatorOrId === "string" ? creators.find((c) => c.id === creatorOrId) : creatorOrId;
    const creatorId = typeof creatorOrId === "string" ? creatorOrId : creatorOrId.id;

    try {
      await startFreeTrial(creatorId);
      setCreatorStatus(creatorId, "Active");

      const now = new Date();
      const expDate = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
      let emailSent = false;
      if (creator?.contact?.email) {
        try {
          const emailRes = await sendCreatorEmailFn({
            data: {
              type: "subscription_activated",
              to: creator.contact.email,
              name: creator.name || creator.displayName || "Influencer",
              planName: "3 Days Free Trial",
              expiresAt: expDate.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              }),
              amountPaid: 0,
              upgradeSource: "admin_extension",
            },
          });
          emailSent = emailRes.success;
        } catch (e) {
          console.warn("Failed to send trial grant email:", e);
        }
      }

      setActionFeedback({
        id: creatorId,
        msg: `⚡ 3-Day Free Trial activated!${emailSent ? " (Email sent)" : ""}`,
        type: "success",
      });
      await refreshFromSupabase(true);
    } catch (err) {
      setActionFeedback({ id: creatorId, msg: `Error: ${String(err)}`, type: "error" });
    }
    clearActionFeedback();
  };

  const handleActivatePass = async (creator: Creator, planId: string, duration: string) => {
    try {
      await activateSubscription({
        creatorId: creator.id,
        planId,
        duration,
        price: 0,
      });
      setCreatorStatus(creator.id, "Active");

      const now = new Date();
      const base =
        creator.subscriptionExpiresAt && new Date(creator.subscriptionExpiresAt).getTime() > now.getTime()
          ? new Date(creator.subscriptionExpiresAt)
          : now;
      const durationDays = planId === "1m" ? 30 : planId === "3m" ? 90 : planId === "6m" ? 180 : 365;
      const newExpiry = new Date(base.getTime() + durationDays * 24 * 60 * 60 * 1000);

      let emailSent = false;
      if (creator.contact?.email) {
        try {
          const emailRes = await sendCreatorEmailFn({
            data: {
              type: "subscription_activated",
              to: creator.contact.email,
              name: creator.name || creator.displayName || "Influencer",
              planName: `${duration} Influencer Subscription`,
              expiresAt: newExpiry.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              }),
              amountPaid: 0,
              upgradeSource: "admin_extension",
            },
          });
          emailSent = emailRes.success;
        } catch (e) {
          console.warn("Failed to send admin activation email:", e);
        }
      }

      setActionFeedback({
        id: creator.id,
        msg: `💎 ${duration} subscription activated!${emailSent ? " (Email sent)" : ""}`,
        type: "success",
      });
      await refreshFromSupabase(true);
    } catch (err) {
      setActionFeedback({ id: creator.id, msg: `Error: ${String(err)}`, type: "error" });
    }
    clearActionFeedback();
  };

  const handleSendReminder = async (creator: Creator) => {
    if (!creator.contact?.email) {
      setActionFeedback({
        id: creator.id,
        msg: "Cannot send reminder: No contact email found on this profile draft.",
        type: "error",
      });
      clearActionFeedback();
      return;
    }
    setSendingReminderId(creator.id);
    try {
      const res = await sendCreatorEmailFn({
        data: {
          type: "draft_reminder",
          to: creator.contact.email,
          name: creator.name || creator.displayName || "Creator",
        },
      });
      if (res.success) {
        setReminderSentMap((prev) => ({ ...prev, [creator.id]: true }));
        setActionFeedback({
          id: creator.id,
          msg: `✉️ Reminder email sent to ${creator.contact.email}!`,
          type: "success",
        });
      } else {
        setActionFeedback({
          id: creator.id,
          msg: `Failed to send email: ${res.error || "Unknown error"}`,
          type: "error",
        });
      }
    } catch (err) {
      setActionFeedback({
        id: creator.id,
        msg: `Failed to send email: ${String(err)}`,
        type: "error",
      });
    } finally {
      setSendingReminderId(null);
      clearActionFeedback();
    }
  };

  const handleExtendExpiry = async (creator: Creator, extraDays: number) => {
    try {
      const now = new Date();
      const base = creator.subscriptionExpiresAt && new Date(creator.subscriptionExpiresAt).getTime() > now.getTime()
        ? new Date(creator.subscriptionExpiresAt)
        : now;
      const newExpiry = new Date(base.getTime() + extraDays * 24 * 60 * 60 * 1000);
      await supabaseDb.updateSubscriptionExpiry(creator.id, newExpiry, creator.referralBonusDays ?? 0);
      await supabaseDb.updateCreatorStatus(creator.id, "Active");
      setCreatorStatus(creator.id, "Active");

      let emailSent = false;
      if (creator.contact?.email) {
        try {
          const emailRes = await sendCreatorEmailFn({
            data: {
              type: "subscription_activated",
              to: creator.contact.email,
              name: creator.name || creator.displayName || "Influencer",
              planName: `+${extraDays} Days Extension`,
              extensionDays: extraDays,
              expiresAt: newExpiry.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
              }),
              amountPaid: 0,
              upgradeSource: "admin_extension",
            },
          });
          emailSent = emailRes.success;
        } catch (e) {
          console.warn("Failed to send extension email:", e);
        }
      }

      setActionFeedback({
        id: creator.id,
        msg: `⏳ Extended by +${extraDays} days! New expiry: ${newExpiry.toLocaleDateString("en-IN")}${emailSent ? " (Email sent)" : ""}`,
        type: "success",
      });
      await refreshFromSupabase(true);
    } catch (err) {
      setActionFeedback({ id: creator.id, msg: `Error: ${String(err)}`, type: "error" });
    }
    clearActionFeedback();
  };

  // Helper functions for date formatting
  const formatDateToInput = (d: Date | string): string => {
    const date = typeof d === "string" ? new Date(d) : d;
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  const getTodayStr = () => formatDateToInput(new Date());
  const getTomorrowStr = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return formatDateToInput(tomorrow);
  };
  const getFutureDateStr = (days: number) => {
    const future = new Date();
    future.setDate(future.getDate() + days);
    return formatDateToInput(future);
  };

  // Discount Codes state
  const [discountCodes, setDiscountCodes] = useState<DiscountCode[]>([]);
  const [loadingCodes, setLoadingCodes] = useState(false);

  // New code form state
  const [newCodeName, setNewCodeName] = useState("");
  const [discountPercent, setDiscountPercent] = useState<number>(30);
  const [startDate, setStartDate] = useState<string>(getTodayStr());
  const [endDate, setEndDate] = useState<string>(getFutureDateStr(6));
  const [validityDays, setValidityDays] = useState<number>(7);
  const [maxUsesInput, setMaxUsesInput] = useState<string>("");
  const [notesInput, setNotesInput] = useState<string>("");
  const [selectedApplicablePlans, setSelectedApplicablePlans] = useState<string[]>([
    "1m",
    "3m",
    "6m",
    "1y",
  ]);
  const [targetEmailInput, setTargetEmailInput] = useState<string>("");
  const [targetPhoneInput, setTargetPhoneInput] = useState<string>("");
  const [creatingCode, setCreatingCode] = useState(false);
  const [createError, setCreateError] = useState("");
  const [createSuccess, setCreateSuccess] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Edit Code Modal State
  const [editingCode, setEditingCode] = useState<DiscountCode | null>(null);
  const [editCodeName, setEditCodeName] = useState("");
  const [editDiscountPercent, setEditDiscountPercent] = useState<number>(30);
  const [editStartDate, setEditStartDate] = useState<string>(getTodayStr());
  const [editEndDate, setEditEndDate] = useState<string>(getFutureDateStr(6));
  const [editValidityDays, setEditValidityDays] = useState<number>(7);
  const [editIsActive, setEditIsActive] = useState<boolean>(true);
  const [editApplicablePlans, setEditApplicablePlans] = useState<string[]>([]);
  const [editTargetEmail, setEditTargetEmail] = useState<string>("");
  const [editTargetPhone, setEditTargetPhone] = useState<string>("");
  const [editMaxUses, setEditMaxUses] = useState<string>("");
  const [editNotes, setEditNotes] = useState<string>("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState("");

  // Campaign Referral Attribution state
  const [selectedAttributionCode, setSelectedAttributionCode] = useState<string>("all");
  const [expandedReferrerId, setExpandedReferrerId] = useState<string | null>(null);
  const [attributionModalCode, setAttributionModalCode] = useState<DiscountCode | null>(null);

  // Load discount codes when tab is opened
  const loadDiscountCodes = async () => {
    setLoadingCodes(true);
    try {
      const data = await supabaseDb.fetchDiscountCodes();
      setDiscountCodes(data);
    } finally {
      setLoadingCodes(false);
    }
  };

  useEffect(() => {
    if (tab === "Discount Codes") {
      loadDiscountCodes();
    }
  }, [tab]);

  const generateRandomCode = () => {
    const prefixes = ["DEAL", "SAVE", "OFFER", "VIP", "CREATOR", "PROMO"];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const num = Math.floor(1000 + Math.random() * 9000);
    setNewCodeName(`${prefix}${num}`);
  };

  const togglePlanSelection = (planId: string) => {
    setSelectedApplicablePlans((prev) =>
      prev.includes(planId) ? prev.filter((p) => p !== planId) : [...prev, planId],
    );
  };

  const selectAllPlans = () => {
    setSelectedApplicablePlans(PLANS.map((p) => p.id));
  };

  const clearAllPlans = () => {
    setSelectedApplicablePlans([]);
  };

  const handleCreateCode = async () => {
    setCreateError("");
    setCreateSuccess("");

    const codeToCreate = newCodeName.trim().toUpperCase();
    if (!codeToCreate) {
      setCreateError("Please enter a code name or click generate.");
      return;
    }

    if (discountPercent <= 0 || discountPercent > 100) {
      setCreateError("Discount percentage must be between 1% and 100%.");
      return;
    }

    if (selectedApplicablePlans.length === 0) {
      setCreateError("Please select at least one subscription plan this promo applies to.");
      return;
    }

    if (!startDate || !endDate) {
      setCreateError("Please select start and end dates.");
      return;
    }

    if (new Date(endDate).getTime() < new Date(startDate).getTime()) {
      setCreateError("End date cannot be earlier than start date.");
      return;
    }

    const fromDate = `${startDate}T00:00:00`;
    const untilDate = `${endDate}T23:59:59.999`;
    const diffMs = new Date(untilDate).getTime() - new Date(fromDate).getTime();
    const calculatedValidityDays = Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));

    setCreatingCode(true);

    try {
      const maxUses = maxUsesInput.trim() ? parseInt(maxUsesInput.trim(), 10) : undefined;
      const res = await supabaseDb.createDiscountCode({
        code: codeToCreate,
        discountPercent,
        discountType: "percentage",
        discountValue: discountPercent,
        validFrom: fromDate,
        validUntil: untilDate,
        validityDays: calculatedValidityDays,
        isActive: true,
        maxUses: isNaN(maxUses as number) ? undefined : maxUses,
        notes: notesInput.trim(),
        targetEmail: targetEmailInput.trim() || undefined,
        targetPhone: targetPhoneInput.trim() || undefined,
        applicablePlans: selectedApplicablePlans,
      });

      if (!res.success || !res.code) {
        setCreateError(res.error || "Failed to create discount code.");
        return;
      }

      const isFuture = new Date(fromDate).getTime() > Date.now();
      const modeMsg = isFuture
        ? `It is scheduled from ${new Date(res.code.validFrom).toLocaleDateString("en-IN", { month: "short", day: "numeric" })} to ${new Date(res.code.validUntil).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })} and will auto-activate.`
        : `It is active until ${new Date(res.code.validUntil).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}.`;

      setCreateSuccess(`Code ${res.code.code} saved successfully! ${modeMsg}`);
      setDiscountCodes((prev) => [res.code!, ...prev]);
      setNewCodeName("");
      setNotesInput("");
      setMaxUsesInput("");
      setTargetEmailInput("");
      setTargetPhoneInput("");
    } catch (e: any) {
      setCreateError(e.message || "Failed to create discount code.");
    } finally {
      setCreatingCode(false);
    }
  };

  const handleOpenEdit = (dc: DiscountCode) => {
    setEditingCode(dc);
    setEditCodeName(dc.code);
    setEditDiscountPercent(dc.discountPercent);
    setEditIsActive(dc.isActive);
    setEditApplicablePlans(dc.applicablePlans || PLANS.map((p) => p.id));
    setEditTargetEmail(dc.targetEmail || "");
    setEditTargetPhone(dc.targetPhone || "");
    setEditMaxUses(dc.maxUses != null ? String(dc.maxUses) : "");
    setEditNotes(dc.notes || "");
    setEditError("");

    const fromDateStr = formatDateToInput(dc.validFrom);
    const untilDateStr = formatDateToInput(dc.validUntil);
    setEditStartDate(fromDateStr);
    setEditEndDate(untilDateStr);
    setEditValidityDays(dc.validityDays);
  };

  const handleSaveEdit = async () => {
    if (!editingCode) return;
    setEditError("");

    const codeToUpdate = editCodeName.trim().toUpperCase();
    if (!codeToUpdate) {
      setEditError("Please enter a code name.");
      return;
    }

    if (editDiscountPercent <= 0 || editDiscountPercent > 100) {
      setEditError("Discount percentage must be between 1% and 100%.");
      return;
    }

    if (editApplicablePlans.length === 0) {
      setEditError("Please select at least one applicable subscription plan.");
      return;
    }

    if (!editStartDate || !editEndDate) {
      setEditError("Please select start and end dates.");
      return;
    }

    if (new Date(editEndDate).getTime() < new Date(editStartDate).getTime()) {
      setEditError("End date cannot be earlier than start date.");
      return;
    }

    const validFrom = `${editStartDate}T00:00:00`;
    const validUntil = `${editEndDate}T23:59:59.999`;
    const diffMs = new Date(validUntil).getTime() - new Date(validFrom).getTime();
    const calculatedDays = Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));

    setSavingEdit(true);
    try {
      const maxUses = editMaxUses.trim() ? parseInt(editMaxUses.trim(), 10) : null;
      const res = await supabaseDb.updateDiscountCode(editingCode.id, {
        code: codeToUpdate,
        discountPercent: editDiscountPercent,
        discountType: "percentage",
        discountValue: editDiscountPercent,
        validFrom,
        validUntil,
        validityDays: calculatedDays,
        isActive: editIsActive,
        maxUses: maxUses === null || isNaN(maxUses) ? null : maxUses,
        notes: editNotes.trim(),
        targetEmail: editTargetEmail.trim() || null,
        targetPhone: editTargetPhone.trim() || null,
        applicablePlans: editApplicablePlans,
      });

      if (!res.success || !res.code) {
        setEditError(res.error || "Failed to update discount code.");
        return;
      }

      setDiscountCodes((prev) =>
        prev.map((c) => (c.id === editingCode.id ? res.code! : c)),
      );
      setEditingCode(null);
    } catch (e: any) {
      setEditError(e.message || "Failed to update discount code.");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleCode = async (id: string, currentStatus: boolean) => {
    const nextStatus = !currentStatus;
    const ok = await supabaseDb.toggleDiscountCodeActive(id, nextStatus);
    if (ok) {
      setDiscountCodes((prev) =>
        prev.map((c) => (c.id === id ? { ...c, isActive: nextStatus } : c)),
      );
    }
  };

  const handleDeleteCode = async (id: string, codeName: string) => {
    if (!confirm(`Are you sure you want to delete code "${codeName}"?`)) return;
    const ok = await supabaseDb.deleteDiscountCode(id);
    if (ok) {
      setDiscountCodes((prev) => prev.filter((c) => c.id !== id));
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const pendingPayouts = withdrawalRequests.filter((r) => r.status === "pending").length;
  const pendingSpecialRefs = creators.filter((c) => c.specialReferralProgram?.status === "pending").length;
  const totalPendingAction = pendingPayouts + pendingSpecialRefs + reports.length;

  const activeCreatorsCount = creators.filter((c) => c.status === "Active").length;
  const now = Date.now();
  const paidSubCount = creators.filter((c) =>
    subscriptions.some(
      (s) =>
        s.creatorId === c.id &&
        !s.isTrial &&
        s.planId !== "trial-3d" &&
        (s.price ?? 0) > 0 &&
        new Date(s.expiresAt || s.startedAt).getTime() > now,
    ),
  ).length;

  const funnelCounts = useMemo(() => {
    const currentTime = Date.now();
    const total = creators.length;
    const paid = creators.filter((c) =>
      subscriptions.some(
        (s) =>
          s.creatorId === c.id &&
          !s.isTrial &&
          s.planId !== "trial-3d" &&
          (s.price ?? 0) > 0 &&
          new Date(s.expiresAt || s.startedAt).getTime() > currentTime,
      ),
    ).length;
    const promo100 = creators.filter((c) => {
      if (c.status === "Draft") return false;
      const hasRealPaid = subscriptions.some(
        (s) =>
          s.creatorId === c.id &&
          !s.isTrial &&
          s.planId !== "trial-3d" &&
          (s.price ?? 0) > 0 &&
          new Date(s.expiresAt || s.startedAt).getTime() > currentTime,
      );
      if (hasRealPaid) return false;
      return subscriptions.some(
        (s) =>
          s.creatorId === c.id &&
          !s.isTrial &&
          s.planId !== "trial-3d" &&
          (s.price === 0 || s.price == null) &&
          new Date(s.expiresAt || s.startedAt).getTime() > currentTime,
      );
    }).length;
    const trial = creators.filter((c) => {
      if (c.status === "Draft") return false;
      const hasPaidOrPromo = subscriptions.some(
        (s) =>
          s.creatorId === c.id &&
          !s.isTrial &&
          s.planId !== "trial-3d" &&
          new Date(s.expiresAt || s.startedAt).getTime() > currentTime,
      );
      if (hasPaidOrPromo) return false;
      const creatorSubs = subscriptions.filter((s) => s.creatorId === c.id);
      let latestSubExpTime = 0;
      for (const s of creatorSubs) {
        if (s.expiresAt) {
          const t = new Date(s.expiresAt).getTime();
          if (t > latestSubExpTime) latestSubExpTime = t;
        }
      }
      const creatorExplicitExpTime = c.subscriptionExpiresAt ? new Date(c.subscriptionExpiresAt).getTime() : 0;
      const expTime = Math.max(creatorExplicitExpTime, latestSubExpTime);
      return (Boolean(c.trialStartedAt) && expTime > currentTime) || (c.status === "Active" && expTime > currentTime);
    }).length;
    const draft = creators.filter(
      (c) => c.status === "Draft",
    ).length;
    const expired = creators.filter((c) => {
      if (c.status === "Draft") return false;
      const creatorSubs = subscriptions.filter((s) => s.creatorId === c.id);
      let latestSubExpTime = 0;
      for (const s of creatorSubs) {
        if (s.expiresAt) {
          const t = new Date(s.expiresAt).getTime();
          if (t > latestSubExpTime) latestSubExpTime = t;
        }
      }
      const creatorExplicitExpTime = c.subscriptionExpiresAt ? new Date(c.subscriptionExpiresAt).getTime() : 0;
      const expTime = Math.max(creatorExplicitExpTime, latestSubExpTime);
      const hasValidPlan = expTime > currentTime;
      return !hasValidPlan && (c.status === "Expired" || (expTime > 0 && expTime <= currentTime));
    }).length;
    const inactive = creators.filter(
      (c) => c.status === "Inactive" || c.status === "Suspended",
    ).length;

    return { total, paid, promo100, trial, draft, expired, inactive };
  }, [creators, subscriptions]);

  const CREATOR_FUNNEL_ITEMS = [
    { id: "all" as const, label: "All Profiles", icon: Users, count: funnelCounts.total, color: "text-foreground" },
    { id: "paid" as const, label: "Paid Plans (₹)", icon: CreditCard, count: funnelCounts.paid, color: "text-emerald-600 dark:text-emerald-400" },
    { id: "trial" as const, label: "Free Trials", icon: Zap, count: funnelCounts.trial, color: "text-sky-600 dark:text-sky-400" },
    { id: "draft" as const, label: "Backed Out Drafts", icon: Clock, count: funnelCounts.draft, color: "text-amber-600 dark:text-amber-400" },
    { id: "promo100" as const, label: "100% OFF Pass", icon: Tag, count: funnelCounts.promo100, color: "text-purple-600 dark:text-purple-400" },
    { id: "expired" as const, label: "Expired", icon: AlertTriangle, count: funnelCounts.expired, color: "text-rose" },
    { id: "inactive" as const, label: "Inactive / Hold", icon: LogOut, count: funnelCounts.inactive, color: "text-muted-foreground" },
  ];

  type NavItem = {
    id: (typeof TABS)[number];
    label: string;
    icon: typeof BarChart3;
    count?: number;
    badge?: number;
    badgeType?: "warning" | "danger";
  };

  const NAV_SECTIONS: { title: string; items: NavItem[] }[] = [
    {
      title: "Overview",
      items: [
        { id: "Analytics" as const, label: "Analytics & Traffic", icon: BarChart3 },
      ],
    },
    {
      title: "Directory",
      items: [
        { id: "Creators" as const, label: "Creators", icon: Users, count: creators.length },
        { id: "Businesses" as const, label: "Businesses", icon: Building2, count: businessAccounts.length },
      ],
    },
    {
      title: "Monetization",
      items: [
        { id: "Subscriptions" as const, label: "Subscriptions", icon: CreditCard },
        { id: "Discount Codes" as const, label: "Discount Codes", icon: Tag, count: discountCodes.length },
        {
          id: "Special Referrals" as const,
          label: "Referrals & Payouts",
          icon: Wallet,
          badge: pendingPayouts + pendingSpecialRefs,
          badgeType: "warning" as const,
        },
      ],
    },
    {
      title: "Safety & Settings",
      items: [
        {
          id: "Reports" as const,
          label: "Reported Profiles",
          icon: AlertTriangle,
          badge: reports.length,
          badgeType: "danger" as const,
        },
        { id: "Taxonomy" as const, label: "Categories & Cities", icon: Layers },
      ],
    },
  ];

  const currentTabMeta = (() => {
    switch (tab) {
      case "Analytics":
        return { title: "Analytics & Footprints", subtitle: "Live traffic, visitor cities, page impressions, and contact inquiries" };
      case "Creators":
        return { title: "Creator Directory", subtitle: "Manage creator profiles, subscription passes, verified badges, and reviews" };
      case "Businesses":
        return { title: "Registered Businesses", subtitle: "Brands, agencies, and clients registered on Influencer Dhundo" };
      case "Subscriptions":
        return { title: "Subscriptions & Access", subtitle: "Creator subscription passes, expiry dates, and trial access" };
      case "Discount Codes":
        return { title: "Discount & Referral Codes", subtitle: "Create promo codes, attribution discounts, and 100% off passes" };
      case "Special Referrals":
        return { title: "Special Referrals & Payouts", subtitle: "Affiliate program applications, commissions, and UPI withdrawals" };
      case "Reports":
        return { title: "Reported Profiles", subtitle: "Review and resolve user-flagged profiles and policy violations" };
      case "Taxonomy":
        return { title: "Categories & Cities", subtitle: "Manage platform search taxonomy, popular hubs, and niches" };
      default:
        return { title: "Admin Portal", subtitle: "Manage the platform" };
    }
  })();

  return (
    <div className="w-full min-h-[calc(100vh-57px)]">
      {/* ── MOBILE SLIDE-OUT DRAWER OVERLAY (< lg) ── */}
      {sidebarVisible && (
        <div className="lg:hidden">
          {/* Backdrop */}
          <div
            onClick={() => setSidebarVisible(false)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs transition-opacity"
            aria-hidden="true"
          />

          {/* Mobile Drawer Panel */}
          <aside
            className="fixed inset-y-0 left-0 z-50 w-72 sm:w-80 bg-card border-r border-border shadow-2xl p-4 flex flex-col justify-between overflow-y-auto animate-in slide-in-from-left duration-200"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation Drawer"
          >
            <div>
              <div className="flex items-center justify-between pb-3.5 border-b border-border/70">
                <span className="text-xs font-bold tracking-tight text-foreground select-none">
                  Admin Portal
                </span>

                <button
                  type="button"
                  onClick={() => setSidebarVisible(false)}
                  className="size-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors cursor-pointer"
                  title="Close navigation"
                  aria-label="Close navigation"
                >
                  <X className="size-4" />
                </button>
              </div>

              <div className="py-2 px-2.5 my-2.5 rounded-xl bg-secondary/40 border border-border/50 text-[11px] text-muted-foreground truncate">
                Admin: <strong className="text-foreground">{adminUser?.name || adminUser?.email || "Admin"}</strong>
              </div>

              {/* Mobile Nav Groups */}
              <nav className="space-y-3.5 mt-2">
                {NAV_SECTIONS.map((sec) => (
                  <div key={sec.title}>
                    <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70 mb-1">
                      {sec.title}
                    </div>
                    <div className="space-y-0.5">
                      {sec.items.map((item) => {
                        const Icon = item.icon;
                        const isActive = tab === item.id;
                        return (
                          <div key={item.id} className="space-y-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setTab(item.id);
                                if (item.id !== "Creators") {
                                  setSidebarVisible(false);
                                }
                              }}
                              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                                isActive
                                  ? "bg-foreground text-background shadow-xs font-bold"
                                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                              }`}
                            >
                              <span className="flex items-center gap-2.5">
                                <Icon className={`size-4 shrink-0 ${isActive ? "text-background" : "text-muted-foreground"}`} />
                                <span>{item.label}</span>
                              </span>

                              {typeof item.count === "number" && (
                                <span
                                  className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono ${
                                    isActive
                                      ? "bg-background/20 text-background"
                                      : "bg-secondary text-muted-foreground"
                                  }`}
                                >
                                  {item.count}
                                </span>
                              )}

                              {Boolean(item.badge && item.badge > 0) && (
                                <span
                                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                                    item.badgeType === "danger"
                                      ? "bg-rose-500 text-white animate-pulse"
                                      : "bg-amber-500 text-white"
                                  }`}
                                >
                                  {item.badge}
                                </span>
                              )}
                            </button>

                            {/* Nested Creator Funnel Sub-navigation */}
                            {item.id === "Creators" && tab === "Creators" && (
                              <div className="pl-6 pr-1 pt-0.5 pb-1 space-y-0.5">
                                {CREATOR_FUNNEL_ITEMS.map((sub) => {
                                  const isSubActive = creatorFunnelFilter === sub.id;
                                  const SubIcon = sub.icon;
                                  return (
                                    <button
                                      key={sub.id}
                                      type="button"
                                      onClick={() => {
                                        setTab("Creators");
                                        setCreatorFunnelFilter(sub.id);
                                        setCreatorStatusFilter("All");
                                        setSidebarVisible(false);
                                      }}
                                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                        isSubActive
                                          ? "bg-secondary text-foreground font-bold"
                                          : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                                      }`}
                                    >
                                      <span className="flex items-center gap-2 truncate">
                                        <SubIcon className={`size-3.5 shrink-0 ${isSubActive ? "text-saffrondeep" : sub.color}`} />
                                        <span className="truncate">{sub.label}</span>
                                      </span>
                                      <span className="text-[10px] font-mono text-muted-foreground px-1.5 py-0.2 rounded bg-background/80">
                                        {sub.count}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </nav>
            </div>

            <div className="pt-3 border-t border-border/70 space-y-1 mt-4">
              <Button
                variant="ghost"
                className="w-full flex items-center justify-start gap-2 px-3 py-2 text-xs text-muted-foreground hover:text-amber-600 dark:hover:text-amber-400 cursor-pointer"
                onClick={async () => {
                  setSidebarVisible(false);
                  await signOutAdmin();
                  lockAndCloakAdminPortal();
                }}
              >
                <Lock className="size-3.5" />
                <span>Lock &amp; Cloak</span>
              </Button>
              <Button
                variant="ghost"
                className="w-full flex items-center justify-start gap-2 px-3 py-2 text-xs text-muted-foreground hover:text-rose cursor-pointer"
                onClick={() => {
                  setSidebarVisible(false);
                  signOutAdmin();
                }}
              >
                <LogOut className="size-3.5" />
                <span>Sign out</span>
              </Button>
            </div>
          </aside>
        </div>
      )}

      {/* ── SIDEBAR FLOATING TOGGLE (shown at left edge on mobile & when desktop sidebar is hidden) ── */}
      {!sidebarVisible && (
        <button
          type="button"
          onClick={() => {
            setSidebarVisible(true);
            try { localStorage.setItem("cc_admin_sidebar_visible", "true"); } catch {}
          }}
          className="flex fixed left-0 top-20 lg:top-16 z-30 items-center justify-center w-7 h-14 sm:h-16 bg-card border border-l-0 border-border rounded-r-xl shadow-md text-muted-foreground hover:text-saffrondeep hover:bg-secondary active:scale-95 transition-all cursor-pointer group"
          title="Open sidebar"
          aria-label="Open Admin Sidebar"
        >
          <ChevronRight className="size-4 group-hover:translate-x-0.5 transition-transform" />
          {totalPendingAction > 0 && (
            <span className="absolute top-2 right-1.5 size-2 rounded-full bg-amber-500" />
          )}
        </button>
      )}

      {/* ── DESKTOP SIDEBAR (DOCKED DIRECTLY TO LEFT EDGE OF SCREEN) ── */}
      <aside
        className={`hidden lg:flex fixed left-0 top-16 bottom-0 z-20 bg-card border-r border-border shadow-xs flex-col justify-between overflow-x-hidden overflow-y-auto transition-[width,transform] duration-300 ease-in-out p-3 ${
          !sidebarVisible
            ? sidebarExpanded
              ? "-translate-x-full w-64 pointer-events-none"
              : "-translate-x-full w-16 pointer-events-none"
            : sidebarExpanded
            ? "w-64 translate-x-0"
            : "w-16 items-center translate-x-0"
        }`}
      >
            {/* Top Header & Navigation */}
            <div className={sidebarExpanded ? "w-full min-w-[232px]" : "w-full"}>
              {sidebarExpanded ? (
                /* Expanded Header */
                <div className="flex items-center justify-between h-10 pb-3 border-b border-border/60 w-full">
                  <span className="text-xs font-bold tracking-tight text-foreground whitespace-nowrap select-none">
                    Admin Portal
                  </span>

                  <div className="flex items-center gap-1 shrink-0">
                    {/* Collapse to icons button */}
                    <button
                      type="button"
                      onClick={() => {
                        setSidebarExpanded(false);
                        try {
                          localStorage.setItem("cc_admin_sidebar_expanded", "false");
                        } catch {}
                      }}
                      className="size-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors duration-150 cursor-pointer"
                      title="Collapse to icons only"
                      aria-label="Collapse sidebar"
                    >
                      <ChevronLeft className="size-4" />
                    </button>
                    {/* Hide completely button */}
                    <button
                      type="button"
                      onClick={() => {
                        setSidebarVisible(false);
                        try {
                          localStorage.setItem("cc_admin_sidebar_visible", "false");
                        } catch {}
                      }}
                      className="size-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors duration-150 cursor-pointer"
                      title="Hide sidebar completely"
                      aria-label="Close sidebar"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                </div>
              ) : (
                /* Collapsed (Mini Rail) Header - Only Arrow Icon (exact same height & vertical position) */
                <div className="flex items-center justify-center h-10 pb-3 border-b border-border/60 w-full">
                  <button
                    type="button"
                    onClick={() => {
                      setSidebarExpanded(true);
                      try {
                        localStorage.setItem("cc_admin_sidebar_expanded", "true");
                      } catch {}
                    }}
                    className="size-7 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors duration-150 cursor-pointer"
                    title="Expand sidebar"
                    aria-label="Expand sidebar"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              )}

              {/* Navigation Items */}
              <nav className={`mt-3 ${sidebarExpanded ? "space-y-4" : "space-y-2 w-full flex flex-col items-center"}`}>
                {NAV_SECTIONS.map((sec) => (
                  <div key={sec.title} className={sidebarExpanded ? "w-full" : "w-full flex flex-col items-center"}>
                    {sidebarExpanded && (
                      <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground/70 mb-1 whitespace-nowrap select-none">
                        {sec.title}
                      </div>
                    )}
                    <div className={sidebarExpanded ? "space-y-0.5" : "space-y-0.5 w-full flex flex-col items-center"}>
                      {sec.items.map((item) => {
                        const Icon = item.icon;
                        const isActive = tab === item.id;

                        if (!sidebarExpanded) {
                          // Icon-only Mini Rail Button (snappy hover, zero OS tooltip interference, zero repaint loop)
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setTab(item.id)}
                              className={`group size-9 rounded-xl flex items-center justify-center transition-colors duration-75 ease-out cursor-pointer relative select-none ${
                                isActive
                                  ? "bg-foreground text-background shadow-xs font-bold"
                                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                              }`}
                              aria-label={item.label}
                            >
                              <Icon className={`size-4.5 pointer-events-none transition-colors duration-75 ${isActive ? "text-background" : "text-muted-foreground group-hover:text-foreground"}`} />

                              {/* Badge Dot (solid without continuous repaint animation) */}
                              {Boolean(item.badge && item.badge > 0) && (
                                <span
                                  className={`absolute top-1.5 right-1.5 size-2 rounded-full ring-2 ring-card pointer-events-none ${
                                    item.badgeType === "danger"
                                      ? "bg-rose-500"
                                      : "bg-amber-500"
                                  }`}
                                />
                              )}
                            </button>
                          );
                        }

                        // Full Expanded Row Button (monolithic mouse target, snappy duration-75, no gap strobing)
                        return (
                          <div key={item.id} className="space-y-0.5 w-full">
                            <button
                              type="button"
                              onClick={() => setTab(item.id)}
                              className={`group w-full h-9 flex items-center justify-between px-2.5 rounded-xl text-xs font-semibold transition-colors duration-75 ease-out cursor-pointer whitespace-nowrap select-none ${
                                isActive
                                  ? "bg-foreground text-background shadow-xs font-bold"
                                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                              }`}
                            >
                              <span className="flex items-center gap-2.5 truncate pointer-events-none">
                                <Icon className={`size-4 shrink-0 transition-colors duration-75 ${isActive ? "text-background" : "text-muted-foreground group-hover:text-foreground"}`} />
                                <span className="truncate whitespace-nowrap">{item.label}</span>
                              </span>

                              <div className="flex items-center gap-1 shrink-0 ml-2 pointer-events-none">
                                {typeof item.count === "number" && (
                                  <span
                                    className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono ${
                                      isActive
                                        ? "bg-background/20 text-background"
                                        : "bg-secondary text-muted-foreground"
                                    }`}
                                  >
                                    {item.count}
                                  </span>
                                )}

                                {Boolean(item.badge && item.badge > 0) && (
                                  <span
                                    className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                                      item.badgeType === "danger"
                                        ? "bg-rose-500 text-white"
                                        : "bg-amber-500 text-white"
                                    }`}
                                  >
                                    {item.badge}
                                  </span>
                                )}
                              </div>
                            </button>

                            {/* Nested Creator Funnel Sub-navigation */}
                            {item.id === "Creators" && sidebarExpanded && tab === "Creators" && (
                              <div className="pl-6 pr-1 pt-0.5 pb-1 space-y-0.5 animate-in fade-in duration-150">
                                {CREATOR_FUNNEL_ITEMS.map((sub) => {
                                  const isSubActive = creatorFunnelFilter === sub.id;
                                  const SubIcon = sub.icon;
                                  return (
                                    <button
                                      key={sub.id}
                                      type="button"
                                      onClick={() => {
                                        setTab("Creators");
                                        setCreatorFunnelFilter(sub.id);
                                        setCreatorStatusFilter("All");
                                      }}
                                      className={`w-full h-7 flex items-center justify-between px-2 rounded-lg text-[11px] font-medium transition-colors cursor-pointer select-none ${
                                        isSubActive
                                          ? "bg-secondary text-foreground font-bold shadow-2xs"
                                          : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                                      }`}
                                    >
                                      <span className="flex items-center gap-2 truncate">
                                        <SubIcon className={`size-3 shrink-0 ${isSubActive ? "text-saffrondeep" : sub.color}`} />
                                        <span className="truncate">{sub.label}</span>
                                      </span>
                                      <span className={`text-[10px] font-mono px-1 rounded ${isSubActive ? "bg-background text-foreground font-bold" : "text-muted-foreground"}`}>
                                        {sub.count}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </nav>
            </div>

            {/* Sidebar Bottom Controls */}
            {sidebarExpanded ? (
              <div className="pt-3 mt-4 border-t border-border/60 space-y-0.5 w-full min-w-[232px]">
                <Button
                  variant="ghost"
                  className="w-full flex items-center justify-start gap-2 px-3 py-1.5 text-xs text-muted-foreground hover:text-amber-600 dark:hover:text-amber-400 cursor-pointer h-9 whitespace-nowrap transition-colors duration-75 ease-out select-none"
                  title="Lock and cloak the admin portal on this device (reverts to 404)"
                  onClick={async () => {
                    await signOutAdmin();
                    lockAndCloakAdminPortal();
                  }}
                >
                  <Lock className="size-3.5 shrink-0 pointer-events-none" />
                  <span className="whitespace-nowrap pointer-events-none">Lock &amp; Cloak</span>
                </Button>
                <Button
                  variant="ghost"
                  className="w-full flex items-center justify-start gap-2 px-3 py-1.5 text-xs text-muted-foreground hover:text-rose cursor-pointer h-9 whitespace-nowrap transition-colors duration-75 ease-out select-none"
                  onClick={() => signOutAdmin()}
                >
                  <LogOut className="size-3.5 shrink-0 pointer-events-none" />
                  <span className="whitespace-nowrap pointer-events-none">Sign out</span>
                </Button>
              </div>
            ) : (
              <div className="pt-3 mt-4 border-t border-border/60 flex flex-col items-center gap-1 w-full">
                <button
                  type="button"
                  onClick={async () => {
                    await signOutAdmin();
                    lockAndCloakAdminPortal();
                  }}
                  className="size-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-amber-500 hover:bg-secondary transition-colors duration-75 ease-out cursor-pointer select-none"
                  title="Lock &amp; Cloak"
                >
                  <Lock className="size-4 pointer-events-none" />
                </button>
                <button
                  type="button"
                  onClick={() => signOutAdmin()}
                  className="size-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-rose hover:bg-secondary transition-colors duration-75 ease-out cursor-pointer select-none"
                  title="Sign out"
                >
                  <LogOut className="size-4 pointer-events-none" />
                </button>
              </div>
            )}
      </aside>

      {/* ── MAIN WORKSPACE (DYNAMIC PADDING TO ACCOMMODATE LEFT-DOCKED SIDEBAR) ── */}
      <div
        className={`w-full min-w-0 transition-all duration-300 ease-in-out ${
          !sidebarVisible
            ? "lg:pl-0"
            : sidebarExpanded
            ? "lg:pl-64"
            : "lg:pl-16"
        }`}
      >
        <div className="w-full px-4 sm:px-6 py-6 lg:py-8 min-w-0">
          <main className="w-full space-y-6 min-w-0">
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-border/60 min-w-0">
            <div className="flex items-center gap-3 min-w-0 pl-7 lg:pl-0">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap">
                  <span>Dashboard</span>
                  <span>/</span>
                  <span className="text-foreground">{tab}</span>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground whitespace-nowrap truncate">
                  {currentTabMeta.title}
                </h1>
              </div>
            </div>

            {/* Quick Header Right Items */}
            <div className="flex items-center gap-2">
              {totalPendingAction > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (reports.length > 0) setTab("Reports");
                    else setTab("Special Referrals");
                  }}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-semibold flex items-center gap-1.5 hover:bg-amber-500/20 transition-all cursor-pointer"
                >
                  <AlertCircle className="size-3.5 text-amber-500 animate-pulse" />
                  <span>{totalPendingAction} Action{totalPendingAction === 1 ? "" : "s"} Needed</span>
                </button>
              )}
            </div>
          </div>

        {/* Subtitle */}
        <p className="-mt-3 text-xs text-muted-foreground">
          {currentTabMeta.subtitle}
        </p>

        {/* Compact Top KPI strip (Shown on Analytics view) */}
        {tab === "Analytics" && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div
              onClick={() => setTab("Creators")}
              className="p-3 rounded-xl border border-border/80 bg-card hover:border-primary/40 transition-all cursor-pointer group shadow-2xs"
            >
              <div className="flex items-center justify-between text-muted-foreground mb-1">
                <span className="text-[10px] font-medium group-hover:text-foreground">Total Creators</span>
                <Users className="size-3 text-muted-foreground group-hover:text-saffrondeep transition-colors" />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-bold tracking-tight text-foreground">{creators.length}</span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">{activeCreatorsCount} active</span>
              </div>
            </div>

            <div
              onClick={() => setTab("Businesses")}
              className="p-3 rounded-xl border border-border/80 bg-card hover:border-primary/40 transition-all cursor-pointer group shadow-2xs"
            >
              <div className="flex items-center justify-between text-muted-foreground mb-1">
                <span className="text-[10px] font-medium group-hover:text-foreground">Businesses</span>
                <Building2 className="size-3 text-muted-foreground group-hover:text-saffrondeep transition-colors" />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-bold tracking-tight text-foreground">{businessAccounts.length}</span>
                <span className="text-[10px] text-muted-foreground">registered brands</span>
              </div>
            </div>

            <div
              onClick={() => setTab("Subscriptions")}
              className="p-3 rounded-xl border border-border/80 bg-card hover:border-primary/40 transition-all cursor-pointer group shadow-2xs"
            >
              <div className="flex items-center justify-between text-muted-foreground mb-1">
                <span className="text-[10px] font-medium group-hover:text-foreground">Paid Subscriptions</span>
                <CreditCard className="size-3 text-muted-foreground group-hover:text-saffrondeep transition-colors" />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-lg font-bold tracking-tight text-emerald-600 dark:text-emerald-400">{paidSubCount}</span>
                <span className="text-[10px] text-muted-foreground">active revenue</span>
              </div>
            </div>

            <div
              onClick={() => {
                if (reports.length > 0) setTab("Reports");
                else if (pendingPayouts + pendingSpecialRefs > 0) setTab("Special Referrals");
              }}
              className={`p-3 rounded-xl border transition-all cursor-pointer group shadow-2xs ${
                totalPendingAction > 0
                  ? "border-amber-500/40 bg-amber-500/5 hover:border-amber-500/70"
                  : "border-border/80 bg-card hover:border-primary/40"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-medium text-muted-foreground group-hover:text-foreground">Action Needed</span>
                <AlertCircle className={`size-3 ${totalPendingAction > 0 ? "text-amber-500 animate-pulse" : "text-muted-foreground"}`} />
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className={`text-lg font-bold tracking-tight ${totalPendingAction > 0 ? "text-amber-600 dark:text-amber-400" : "text-foreground"}`}>
                  {totalPendingAction}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {totalPendingAction === 0 ? "all clear" : `${pendingPayouts + pendingSpecialRefs} payouts, ${reports.length} reports`}
                </span>
              </div>
            </div>
          </div>
        )}

      {/* ── TAB 0: ANALYTICS & FOOTPRINTS ──────────────────────────────── */}
      {tab === "Analytics" ? (
        <div className="mt-5">
          <AnalyticsTabContent
            visits={visits}
            loading={loadingVisits}
            range={analyticsRange}
            setRange={setAnalyticsRange}
            autoRefresh={liveAutoRefresh}
            setAutoRefresh={setLiveAutoRefresh}
            onRefresh={() => loadAnalytics(analyticsRange, placesScope)}
            creators={creators}
            visitorPlaces={visitorPlaces}
            loadingPlaces={loadingPlaces}
            placesScope={placesScope}
            setPlacesScope={setPlacesScope}
            contactInquiries={contactInquiries}
            loadingInquiries={loadingInquiries}
            cityDemand={cityDemand}
            loadingCityDemand={loadingCityDemand}
          />
        </div>
      ) : null}

      {/* ── TAB 1: CREATORS & REGISTRATION FUNNEL ────────────────────────────── */}
      {tab === "Creators" ? (
        <div className="mt-5 space-y-5">
          {/* ACTION FEEDBACK ALERT */}
          {actionFeedback && (
            <div
              className={`p-3.5 rounded-2xl flex items-center justify-between text-xs font-semibold border transition-all ${
                actionFeedback.type === "success"
                  ? "bg-tealdeep/15 text-tealdeep border-tealdeep/30"
                  : "bg-rose/15 text-rose border-rose/30"
              }`}
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>{actionFeedback.msg}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionFeedback(null)}
                className="text-muted-foreground hover:text-foreground p-1"
              >
                <X className="size-3.5" />
              </button>
            </div>
          )}

          {/* ── COMPACT CREATOR FUNNEL PILLS ── */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
            {CREATOR_FUNNEL_ITEMS.map((f) => {
              const isActive = creatorFunnelFilter === f.id;
              const Icon = f.icon;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setCreatorFunnelFilter(f.id);
                    setCreatorStatusFilter("All");
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 flex items-center gap-1.5 border transition-all cursor-pointer ${
                    isActive
                      ? "bg-foreground text-background border-foreground shadow-xs font-bold"
                      : "bg-secondary/40 border-border/70 text-muted-foreground hover:bg-secondary hover:text-foreground"
                  }`}
                >
                  <Icon className={`size-3.5 ${isActive ? "text-background" : f.color}`} />
                  <span>{f.label}</span>
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${
                      isActive
                        ? "bg-background/25 text-background"
                        : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    {f.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* ── ⚡ UPCOMING EXPIRATIONS & RENEWAL WATCH (COLLAPSIBLE RETENTION BAR) ── */}
          {(() => {
            const now = Date.now();
            const limit = expiringWindow === "48h"
              ? now + 48 * 60 * 60 * 1000
              : expiringWindow === "7d"
                ? now + 7 * 24 * 60 * 60 * 1000
                : now + 30 * 24 * 60 * 60 * 1000;

            const expiringList = creators.filter((c) => {
              if (c.status === "Draft") return false;
              const expTime = c.subscriptionExpiresAt ? new Date(c.subscriptionExpiresAt).getTime() : 0;
              return expTime > now && expTime <= limit;
            }).sort((a, b) => {
              const tA = a.subscriptionExpiresAt ? new Date(a.subscriptionExpiresAt).getTime() : 0;
              const tB = b.subscriptionExpiresAt ? new Date(b.subscriptionExpiresAt).getTime() : 0;
              return tA - tB;
            });

            if (expiringList.length === 0) return null;

            return (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex size-7 items-center justify-center rounded-lg bg-amber-500/20 text-amber-700 dark:text-amber-300 shrink-0">
                      <Clock className="size-3.5 animate-pulse" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-xs font-bold text-foreground">
                        ⚡ Renewal Watch:{" "}
                        <span className="text-amber-700 dark:text-amber-300">
                          {expiringList.length} creator{expiringList.length === 1 ? "" : "s"} expiring soon
                        </span>
                      </span>
                      <span className="hidden md:inline text-[11px] text-muted-foreground ml-2">
                        (WhatsApp reminder &amp; extension actions available)
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowRenewalWatch((prev) => !prev)}
                    className="px-2.5 py-1 rounded-lg bg-amber-500 text-white text-xs font-semibold hover:bg-amber-600 transition-colors cursor-pointer flex items-center gap-1.5 shadow-2xs"
                  >
                    <span>{showRenewalWatch ? "Hide Cards" : "Review & Extend Expiries"}</span>
                    {showRenewalWatch ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                  </button>
                </div>

                {showRenewalWatch && (
                  <Card className="p-4 bg-amber-500/[0.04] border border-amber-500/30 rounded-2xl shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-amber-500/20">
                      <div>
                        <h3 className="text-sm font-bold text-foreground">
                          ⚡ Subscriptions &amp; Trials Expiring Soon
                        </h3>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Proactive renewal watch — reach out via 1-click WhatsApp before passes expire to keep creator retention high.
                        </p>
                      </div>

                      {/* Window selector */}
                      <div className="flex items-center gap-1.5 self-start sm:self-center">
                        <div className="flex rounded-xl bg-background p-0.5 ring-1 ring-border text-xs">
                          {(
                            [
                              { id: "48h", label: "Next 48 Hours" },
                              { id: "7d", label: "Next 7 Days" },
                              { id: "30d", label: "Next 30 Days" },
                            ] as const
                          ).map((w) => (
                            <button
                              key={w.id}
                              type="button"
                              onClick={() => setExpiringWindow(w.id)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                                expiringWindow === w.id
                                  ? "bg-amber-500 text-white shadow-xs"
                                  : "text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              {w.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {expiringList.map((c) => {
                        const timeLeft = getTimeRemainingText(c.subscriptionExpiresAt);
                        const isTrial = Boolean(c.trialStartedAt);
                        const phoneClean = (c.contact?.whatsapp || c.contact?.phone || "").replace(/\D/g, "");
                        const waNumber = phoneClean.length === 10 ? `91${phoneClean}` : phoneClean;
                        const renewalMsg = `Hi ${c.name}, your Influencer Dhundo creator pass is expiring in ${timeLeft}! Renew today to keep receiving brand sponsorships and client deal inquiries: https://influencerdhundo.com/creator/plans`;
                        const waRenewalUrl = waNumber ? `https://wa.me/${waNumber}?text=${encodeURIComponent(renewalMsg)}` : null;

                        return (
                          <div
                            key={c.id}
                            className="p-3 rounded-xl bg-background border border-amber-500/30 flex flex-col justify-between gap-2.5 shadow-2xs hover:border-amber-500/60 transition-all"
                          >
                            <div>
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <span className="font-bold text-foreground text-xs truncate block">{c.name}</span>
                                  <span className="text-[11px] text-muted-foreground truncate block">
                                    {c.instagram || c.city || "Creator"}
                                  </span>
                                </div>
                                <span className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 flex items-center gap-1">
                                  <Clock className="size-3" />
                                  {timeLeft}
                                </span>
                              </div>

                              <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground font-mono">
                                <span>Expires: {c.subscriptionExpiresAt ? new Date(c.subscriptionExpiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—"}</span>
                                <span>·</span>
                                <span className="font-semibold text-foreground">{isTrial ? "3-Day Trial" : "Paid Pass"}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 pt-2 border-t border-border/50">
                              {waRenewalUrl && (
                                <a
                                  href={waRenewalUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg bg-emerald-500 text-white text-[11px] font-bold hover:bg-emerald-600 transition-colors shadow-2xs"
                                >
                                  <MessageSquare className="size-3" />
                                  <span>WhatsApp Reminder</span>
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => handleActivatePass(c, "1m", "1 Month")}
                                className="py-1.5 px-2 rounded-lg bg-secondary text-foreground text-[11px] font-semibold hover:bg-secondary/80 transition-colors border border-border cursor-pointer"
                                title="Renew with 1 Month subscription"
                              >
                                +1M
                              </button>
                              <button
                                type="button"
                                onClick={() => handleActivatePass(c, "3m", "3 Months")}
                                className="py-1.5 px-2 rounded-lg bg-secondary text-foreground text-[11px] font-semibold hover:bg-secondary/80 transition-colors border border-border cursor-pointer"
                                title="Renew with 3 Months subscription"
                              >
                                +3M
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                )}
              </div>
            );
          })()}

          {/* SEARCH & FILTERS BAR */}
          <Card className="p-4 bg-secondary/30 border border-border/80">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="relative flex-1">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted-foreground">
                  <Search className="size-4" />
                </div>
                <TextInput
                  value={creatorSearch}
                  onChange={(e) => setCreatorSearch(e.target.value)}
                  placeholder="Search by name, instagram, mobile, email, city, locality..."
                  className="pl-10 text-xs sm:text-sm bg-background"
                />
                {creatorSearch && (
                  <button
                    type="button"
                    onClick={() => setCreatorSearch("")}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  value={creatorFunnelFilter}
                  onChange={(e) => setCreatorFunnelFilter(e.target.value as any)}
                  className="rounded-xl bg-background px-3 py-2 text-xs font-semibold ring-1 ring-border focus:ring-2 focus:ring-primary focus:outline-hidden"
                >
                  <option value="all">Funnel: All Profiles</option>
                  <option value="paid">💎 Paid Subscribers (Real Money)</option>
                  <option value="promo100">🎟️ 100% OFF Passes (₹0)</option>
                  <option value="trial">⚡ Free Trial Active</option>
                  <option value="draft">⏳ Backed Out / Draft Leads</option>
                  <option value="expired">🔴 Expired Subscriptions</option>
                  <option value="inactive">⚠️ Inactive / Suspended</option>
                </select>

                <select
                  value={creatorStatusFilter}
                  onChange={(e) => setCreatorStatusFilter(e.target.value)}
                  className="rounded-xl bg-background px-3 py-2 text-xs font-semibold ring-1 ring-border focus:ring-2 focus:ring-primary focus:outline-hidden"
                >
                  <option value="All">All Statuses ({creators.length})</option>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s} ({creators.filter((c) => c.status === s).length})
                    </option>
                  ))}
                </select>

                <select
                  value={creatorCategoryFilter}
                  onChange={(e) => setCreatorCategoryFilter(e.target.value)}
                  className="rounded-xl bg-background px-3 py-2 text-xs font-semibold ring-1 ring-border focus:ring-2 focus:ring-primary focus:outline-hidden max-w-[150px]"
                >
                  <option value="All">All Categories</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                {/* 1-Click Creators CSV Export */}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => exportCreatorsToCsv(filteredCreators, creatorFunnelFilter)}
                  className="px-3 py-2 text-xs flex items-center gap-1.5 bg-background hover:bg-secondary cursor-pointer font-semibold shadow-xs"
                  title="Export filtered creators to CSV"
                >
                  <Download className="size-3.5" />
                  <span>Export CSV ({filteredCreators.length})</span>
                </Button>

                {(creatorSearch || creatorFunnelFilter !== "all" || creatorStatusFilter !== "All" || creatorCategoryFilter !== "All") && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setCreatorSearch("");
                      setCreatorFunnelFilter("all");
                      setCreatorStatusFilter("All");
                      setCreatorCategoryFilter("All");
                    }}
                    className="text-xs text-muted-foreground hover:text-foreground px-2.5 py-2"
                  >
                    Reset
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* CREATOR LIST WITH LIFECYCLE & FUNNEL INTELLIGENCE */}
          {(() => {
            const now = Date.now();
            if (filteredCreators.length === 0) {
              return (
                <Card className="p-8 text-center text-sm text-muted-foreground">
                  No creators match the selected filters or search query.
                </Card>
              );
            }

            return (
              <div className="grid gap-4">
                {filteredCreators.map((c) => {
                  const isDraft = c.status === "Draft";
                  // ── Comprehensive Subscriptions Inspection (Active + Queued) ──
                  const creatorSubs = subscriptions.filter((s) => s.creatorId === c.id);
                  const activeSub = creatorSubs.find((s) => {
                    const started = s.startedAt ? new Date(s.startedAt).getTime() : 0;
                    const expires = s.expiresAt ? new Date(s.expiresAt).getTime() : Infinity;
                    return (
                      !s.isQueued &&
                      s.status !== "queued" &&
                      started <= now &&
                      expires > now
                    );
                  }) || creatorSubs.find((s) => !s.isQueued && s.status === "active");

                  const queuedSubs = creatorSubs.filter((s) => {
                    const started = s.startedAt ? new Date(s.startedAt).getTime() : 0;
                    return s.isQueued || s.status === "queued" || started > now;
                  });

                  const activeRealPaidSub = activeSub && !activeSub.isTrial && activeSub.planId !== "trial-3d" && (activeSub.price ?? 0) > 0 ? activeSub : null;
                  const activePromo100Sub = activeSub && !activeSub.isTrial && activeSub.planId !== "trial-3d" && (activeSub.price === 0 || activeSub.price == null) ? activeSub : null;
                  const activeTrialSub = activeSub && (activeSub.isTrial || activeSub.planId === "trial-3d") ? activeSub : null;
                  const latestQueuedSub = queuedSubs[0];

                  const creatorExplicitExpTime = c.subscriptionExpiresAt ? new Date(c.subscriptionExpiresAt).getTime() : 0;
                  let latestSubExpTime = 0;
                  for (const s of creatorSubs) {
                    if (s.expiresAt) {
                      const t = new Date(s.expiresAt).getTime();
                      if (t > latestSubExpTime) latestSubExpTime = t;
                    }
                  }
                  const expTime = Math.max(creatorExplicitExpTime, latestSubExpTime);
                  const effectiveExpiryDate = expTime > 0 ? new Date(expTime) : null;
                  const hasExpiry = expTime > 0;
                  const hasValidPlan = hasExpiry && expTime > now;
                  const isExpired = !isDraft && !hasValidPlan && (c.status === "Expired" || expTime <= now);
                  
                  const isAdminExtended = !isDraft && hasValidPlan && creatorSubs.length === 0;
                  const isPaidSubscriber = Boolean(activeRealPaidSub) || (!activeTrialSub && !activePromo100Sub && queuedSubs.some(s => (s.price ?? 0) > 0) && hasExpiry && expTime > now);
                  const isPromo100Subscriber = !isPaidSubscriber && (Boolean(activePromo100Sub) || (!activeTrialSub && queuedSubs.some(s => (s.price === 0 || s.price == null)) && hasExpiry && expTime > now));
                  const isTrial = !isDraft && !isExpired && !isPaidSubscriber && !isPromo100Subscriber && (Boolean(activeTrialSub) || Boolean(c.trialStartedAt && hasExpiry && expTime > now));
                  const isLifetimeActive = !isDraft && !isPaidSubscriber && !isPromo100Subscriber && !isTrial && !isExpired && c.status === "Active" && !hasExpiry;

                  const daysRemaining = hasExpiry && expTime > now ? Math.ceil((expTime - now) / (1000 * 60 * 60 * 24)) : null;
                  const daysExpiredAgo = hasExpiry && expTime <= now ? Math.max(1, Math.floor((now - expTime) / (1000 * 60 * 60 * 24))) : null;

                  const phoneClean = (c.contact?.phone || "").replace(/[^0-9]/g, "");
                  const waNumber = phoneClean.length === 10 ? `91${phoneClean}` : phoneClean;
                  const waMsg = isDraft
                    ? `Hi ${c.name}, saw you started registering on Influencer Dhundo! Need any help completing your profile to get business deals?`
                    : isTrial
                      ? `Hi ${c.name}, how is your free trial on Influencer Dhundo going? Let us know if you have any questions!`
                      : isExpired
                        ? `Hi ${c.name}, your Influencer Dhundo pass has expired. Renew today to keep receiving business enquiries!`
                        : `Hi ${c.name}, reaching out from Influencer Dhundo team!`;
                  const waUrl = waNumber ? `https://wa.me/${waNumber}?text=${encodeURIComponent(waMsg)}` : null;

                  return (
                    <Card
                      key={c.id}
                      className={`p-5 transition-all shadow-xs border ${
                        isDraft
                          ? "border-amber-500/40 bg-amber-500/[0.02]"
                          : isPaidSubscriber || isAdminExtended
                            ? "border-emerald-500/40 bg-emerald-500/[0.02]"
                            : isTrial
                              ? "border-sky-500/40 bg-sky-500/[0.02]"
                              : isExpired
                                ? "border-rose/40 bg-rose/[0.02]"
                                : "border-border/80"
                      }`}
                    >
                      <div className="flex flex-col gap-4">
                        {/* TOP ROW: PROFILE PHOTO, NAME, CONTACT, MANAGEMENT BUTTONS */}
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="flex min-w-0 items-start gap-3.5">
                            <div className="relative shrink-0">
                              {c.photo ? (
                                <img
                                  src={c.photo}
                                  alt={c.name}
                                  loading="lazy"
                                  width={816}
                                  height={816}
                                  className="size-14 shrink-0 rounded-2xl object-cover ring-1 ring-border shadow-xs bg-secondary"
                                />
                              ) : (
                                <div className="size-14 shrink-0 rounded-2xl bg-secondary ring-1 ring-border flex items-center justify-center text-muted-foreground/50">
                                  <User className="size-7" />
                                </div>
                              )}
                              {c.featured && (
                                <span
                                  className="absolute -top-1 -right-1 size-3.5 rounded-full bg-saffrondeep ring-2 ring-background shadow-xs"
                                  title="Featured Creator"
                                />
                              )}
                            </div>

                            <div className="min-w-0 space-y-1">
                              {/* NAME & PRIMARY BADGES */}
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-bold text-foreground text-base leading-tight">
                                  {c.name}
                                </p>
                                {c.displayName && c.displayName !== c.name && (
                                  <span className="text-xs text-muted-foreground font-medium">
                                    ({c.displayName})
                                  </span>
                                )}

                                <StatusPill status={isExpired ? "Expired" : (hasValidPlan && c.status === "Expired" ? "Active" : c.status)} />

                                {c.featured ? (
                                  <span className="rounded-full bg-saffrontint px-2 py-0.5 text-[10px] font-semibold text-saffrondeep border border-primary/20">
                                    Featured
                                  </span>
                                ) : null}
                              </div>

                              {/* LOCATION, FOLLOWERS & PRICE */}
                              <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-1.5">
                                <span className="text-foreground/80 font-medium">
                                  {[c.locality, c.city].filter(Boolean).join(", ") || "Location unassigned"}
                                </span>
                                <span>·</span>
                                <span>{formatFollowers(c.followers)} followers</span>
                                <span>·</span>
                                <span className="text-saffrondeep font-semibold">
                                  {formatPrice(c.startingPrice)}
                                </span>
                                {c.categories?.length > 0 && (
                                  <>
                                    <span>·</span>
                                    <span>{c.categories.slice(0, 3).join(", ")}{c.categories.length > 3 ? ` +${c.categories.length - 3}` : ""}</span>
                                  </>
                                )}
                              </p>

                              {/* CONTACT DETAILS & 1-CLICK REACHOUT */}
                              <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs text-muted-foreground">
                                {c.contact?.phone ? (
                                  <span className="font-mono flex items-center gap-1 text-foreground/90">
                                    <Phone className="size-3 text-muted-foreground" />
                                    {c.contact.phone}
                                  </span>
                                ) : null}

                                {c.contact?.email ? (
                                  <span className="font-mono flex items-center gap-1 text-foreground/90">
                                    <Mail className="size-3 text-muted-foreground" />
                                    {c.contact.email}
                                  </span>
                                ) : null}

                                {c.instagram ? (
                                  <a
                                    href={`https://instagram.com/${c.instagram.replace("@", "")}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-tealdeep font-medium hover:underline flex items-center gap-0.5"
                                  >
                                    <span>{c.instagram}</span>
                                    <ExternalLink className="size-2.5" />
                                  </a>
                                ) : null}

                                {waUrl && (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 text-[11px] font-bold hover:bg-emerald-500/25 transition-colors"
                                  >
                                    <MessageSquare className="size-3" />
                                    WhatsApp
                                  </a>
                                )}

                                {c.contact?.phone && (
                                  <a
                                    href={`tel:${c.contact.phone}`}
                                    className="inline-flex items-center gap-1 rounded-lg bg-secondary text-foreground px-2 py-0.5 text-[11px] font-medium hover:bg-secondary/80 transition-colors"
                                  >
                                    <PhoneCall className="size-3" />
                                    Call
                                  </a>
                                )}

                                {isDraft && c.contact?.email && (
                                  <button
                                    type="button"
                                    onClick={() => handleSendReminder(c)}
                                    disabled={sendingReminderId === c.id || Boolean(reminderSentMap[c.id])}
                                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold transition-colors cursor-pointer ${
                                      reminderSentMap[c.id]
                                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                        : "bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-500/25"
                                    }`}
                                  >
                                    {sendingReminderId === c.id ? (
                                      <>
                                        <Loader2 className="size-3 animate-spin" />
                                        <span>Sending...</span>
                                      </>
                                    ) : reminderSentMap[c.id] ? (
                                      <>
                                        <Check className="size-3 text-emerald-600" />
                                        <span>Reminder Sent</span>
                                      </>
                                    ) : (
                                      <>
                                        <Mail className="size-3" />
                                        <span>Send Reminder Email</span>
                                      </>
                                    )}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* RIGHT: ADMIN CONTROLS */}
                          <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-border/50">
                            <Button
                              type="button"
                              variant="ghost"
                              className="px-2.5 py-1.5 text-xs flex items-center gap-1 ring-1 ring-border bg-background hover:bg-secondary cursor-pointer"
                              onClick={() => setEditingCreator(c)}
                            >
                              <Pencil className="size-3 text-saffrondeep" />
                              <span>Edit</span>
                            </Button>

                            <select
                              value={hasValidPlan && c.status === "Expired" ? "Active" : c.status}
                              onChange={(e) =>
                                setCreatorStatus(c.id, e.target.value as CreatorStatus)
                              }
                              className="rounded-xl bg-background px-2.5 py-1.5 text-xs font-semibold ring-1 ring-border focus:ring-2 focus:ring-primary focus:outline-hidden"
                            >
                              {STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>

                            <Button
                              type="button"
                              variant="ghost"
                              className="px-2.5 py-1.5 text-xs ring-1 ring-border"
                              onClick={() => toggleFeatured(c.id)}
                            >
                              {c.featured ? "★ Unfeature" : "☆ Feature"}
                            </Button>

                            {isDraft && c.contact?.email && (
                              <Button
                                type="button"
                                variant="outline"
                                className={`px-2.5 py-1.5 text-xs font-semibold ring-1 transition-all flex items-center gap-1.5 cursor-pointer ${
                                  reminderSentMap[c.id]
                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 ring-emerald-500/40"
                                    : "bg-amber-500/15 hover:bg-amber-500/25 text-amber-800 dark:text-amber-300 ring-amber-500/40"
                                }`}
                                disabled={sendingReminderId === c.id || Boolean(reminderSentMap[c.id])}
                                onClick={() => handleSendReminder(c)}
                                title="Send reminder email to finish incomplete profile setup"
                              >
                                {sendingReminderId === c.id ? (
                                  <>
                                    <Loader2 className="size-3 animate-spin" />
                                    <span>Sending...</span>
                                  </>
                                ) : reminderSentMap[c.id] ? (
                                  <>
                                    <Check className="size-3 text-emerald-500" />
                                    <span>Reminder Sent</span>
                                  </>
                                ) : (
                                  <>
                                    <Mail className="size-3 text-amber-600 dark:text-amber-400" />
                                    <span>Send Reminder</span>
                                  </>
                                )}
                              </Button>
                            )}

                            {!isDraft && (
                              <Link
                                to="/creators/$creatorId"
                                params={{ creatorId: getCreatorProfileSlug(c) }}
                                className="rounded-xl bg-background px-2.5 py-1.5 text-xs font-semibold ring-1 ring-border hover:bg-secondary transition-colors"
                              >
                                View
                              </Link>
                            )}

                            <Button
                              type="button"
                              variant="ghost"
                              className="px-2 py-1.5 text-xs text-rose hover:bg-rose/10"
                              onClick={() => removeCreator(c.id)}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </div>

                        {/* ── DEDICATED PLAN DURATION & VALIDITY STATUS BAR ── */}
                        <div
                          className={`p-3 rounded-xl border flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs ${
                            isDraft
                              ? "bg-amber-500/10 border-amber-500/30"
                              : queuedSubs.length > 0 && isTrial
                                ? "bg-gradient-to-r from-sky-500/10 via-purple-500/10 to-emerald-500/10 border-sky-500/30"
                                : isPaidSubscriber
                                  ? "bg-emerald-500/10 border-emerald-500/30"
                                  : isPromo100Subscriber
                                    ? "bg-purple-500/10 border-purple-500/30"
                                    : isTrial
                                      ? "bg-sky-500/10 border-sky-500/30"
                                      : isExpired
                                        ? "bg-rose/10 border-rose/30"
                                        : "bg-secondary/60 border-border/80"
                          }`}
                        >
                          {/* PLAN NAME & EXPIRATION STATUS */}
                          <div className="flex flex-wrap items-center gap-2">
                            {isDraft ? (
                              <span className="flex items-center gap-1.5 font-bold text-amber-800 dark:text-amber-300">
                                <Clock className="size-4 text-amber-600" />
                                <span>{c.acceptsProductsDetails || "Incomplete Registration (Backed Out)"}</span>
                              </span>
                            ) : isTrial ? (
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="flex items-center gap-1.5 font-bold text-sky-800 dark:text-sky-300">
                                  <Zap className="size-4 text-sky-600" />
                                  <span>Active: 3-Day Free Trial</span>
                                  {activeTrialSub?.expiresAt && (
                                    <span className="font-normal text-sky-700 dark:text-sky-400">
                                      (expires {new Date(activeTrialSub.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })})
                                    </span>
                                  )}
                                </span>

                                {/* QUEUED SUBSCRIPTIONS BADGE */}
                                {queuedSubs.map((qs, i) => (
                                  <span
                                    key={qs.id || i}
                                    className={`flex flex-wrap items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold border shadow-2xs ${
                                      (qs.price ?? 0) > 0
                                        ? "bg-emerald-500/25 text-emerald-950 dark:text-emerald-200 border-emerald-500/50"
                                        : "bg-purple-500/25 text-purple-950 dark:text-purple-200 border-purple-500/50"
                                    }`}
                                  >
                                    <Layers className={`size-3.5 ${(qs.price ?? 0) > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-purple-700 dark:text-purple-400"}`} />
                                    <span>
                                      Queued: {qs.duration}{" "}
                                      {(qs.price ?? 0) > 0
                                        ? `(${formatPrice(qs.price)})`
                                        : `(100% OFF Pass${qs.referralCodeUsed ? ` • ${qs.referralCodeUsed}` : ""})`}
                                    </span>
                                    {qs.startedAt && (
                                      <span className="bg-background/80 rounded px-1.5 py-0.5 font-semibold text-[11px] text-foreground border border-border/60">
                                        📅 Starts: {new Date(qs.startedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                      </span>
                                    )}
                                    {qs.expiresAt && (
                                      <span className="bg-background/80 rounded px-1.5 py-0.5 font-semibold text-[11px] text-foreground border border-border/60">
                                        🏁 Ends: {new Date(qs.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                      </span>
                                    )}
                                  </span>
                                ))}
                              </div>
                            ) : isPaidSubscriber ? (
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-300">
                                  <CreditCard className="size-4 text-emerald-600" />
                                  <span>Paid Plan: {activeRealPaidSub?.duration || latestQueuedSub?.duration || "Paid Subscription"}</span>
                                  {(activeRealPaidSub?.price != null || latestQueuedSub?.price != null) && (
                                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                                      ({formatPrice(activeRealPaidSub?.price ?? latestQueuedSub?.price ?? 0)})
                                    </span>
                                  )}
                                </span>

                                {/* ADDITIONAL QUEUED PLANS */}
                                {queuedSubs.filter((qs) => qs !== activeRealPaidSub).map((qs, i) => (
                                  <span
                                    key={qs.id || i}
                                    className={`flex flex-wrap items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold border shadow-2xs ${
                                      (qs.price ?? 0) > 0
                                        ? "bg-emerald-500/25 text-emerald-950 dark:text-emerald-200 border-emerald-500/50"
                                        : "bg-purple-500/25 text-purple-950 dark:text-purple-200 border-purple-500/50"
                                    }`}
                                  >
                                    <Layers className={`size-3.5 ${(qs.price ?? 0) > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-purple-700 dark:text-purple-400"}`} />
                                    <span>
                                      Queued: {qs.duration}{" "}
                                      {(qs.price ?? 0) > 0
                                        ? `(${formatPrice(qs.price)})`
                                        : `(100% OFF Pass${qs.referralCodeUsed ? ` • ${qs.referralCodeUsed}` : ""})`}
                                    </span>
                                    {qs.startedAt && (
                                      <span className="bg-background/80 rounded px-1.5 py-0.5 font-semibold text-[11px] text-foreground border border-border/60">
                                        📅 Starts: {new Date(qs.startedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                      </span>
                                    )}
                                    {qs.expiresAt && (
                                      <span className="bg-background/80 rounded px-1.5 py-0.5 font-semibold text-[11px] text-foreground border border-border/60">
                                        🏁 Ends: {new Date(qs.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                      </span>
                                    )}
                                  </span>
                                ))}
                              </div>
                            ) : isPromo100Subscriber ? (
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="flex items-center gap-1.5 font-bold text-purple-800 dark:text-purple-300">
                                  <Tag className="size-4 text-purple-600" />
                                  <span>100% OFF Pass: {activePromo100Sub?.duration || latestQueuedSub?.duration || "1 Month"}</span>
                                  <span className="font-semibold text-purple-700 dark:text-purple-400">
                                    (₹0 {activePromo100Sub?.referralCodeUsed || latestQueuedSub?.referralCodeUsed ? `• ${activePromo100Sub?.referralCodeUsed || latestQueuedSub?.referralCodeUsed}` : "Promo"})
                                  </span>
                                </span>

                                {/* ADDITIONAL QUEUED PLANS */}
                                {queuedSubs.filter((qs) => qs !== activePromo100Sub).map((qs, i) => (
                                  <span
                                    key={qs.id || i}
                                    className={`flex flex-wrap items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold border shadow-2xs ${
                                      (qs.price ?? 0) > 0
                                        ? "bg-emerald-500/25 text-emerald-950 dark:text-emerald-200 border-emerald-500/50"
                                        : "bg-purple-500/25 text-purple-950 dark:text-purple-200 border-purple-500/50"
                                    }`}
                                  >
                                    <Layers className={`size-3.5 ${(qs.price ?? 0) > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-purple-700 dark:text-purple-400"}`} />
                                    <span>
                                      Queued: {qs.duration}{" "}
                                      {(qs.price ?? 0) > 0
                                        ? `(${formatPrice(qs.price)})`
                                        : `(100% OFF Pass${qs.referralCodeUsed ? ` • ${qs.referralCodeUsed}` : ""})`}
                                    </span>
                                    {qs.startedAt && (
                                      <span className="bg-background/80 rounded px-1.5 py-0.5 font-semibold text-[11px] text-foreground border border-border/60">
                                        📅 Starts: {new Date(qs.startedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                      </span>
                                    )}
                                    {qs.expiresAt && (
                                      <span className="bg-background/80 rounded px-1.5 py-0.5 font-semibold text-[11px] text-foreground border border-border/60">
                                        🏁 Ends: {new Date(qs.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                      </span>
                                    )}
                                  </span>
                                ))}
                              </div>
                            ) : isExpired ? (
                              <span className="flex items-center gap-1.5 font-bold text-rose">
                                <AlertTriangle className="size-4" />
                                <span>Plan Expired (Needs Renewal)</span>
                              </span>
                            ) : isAdminExtended ? (
                              <span className="flex items-center gap-1.5 font-bold text-tealdeep">
                                <CheckCircle2 className="size-4" />
                                <span>Admin Extended Subscription</span>
                              </span>
                            ) : isLifetimeActive ? (
                              <span className="flex items-center gap-1.5 font-bold text-tealdeep">
                                <CheckCircle2 className="size-4" />
                                <span>Plan: Directory Active (Unrestricted Access)</span>
                              </span>
                            ) : (
                              <span className="flex items-center gap-1.5 font-semibold text-muted-foreground">
                                <span>Status: {c.status}</span>
                              </span>
                            )}

                            {/* TOTAL DAYS REMAINING COUNTDOWN PILL */}
                            {daysRemaining !== null ? (
                              <span className="rounded-lg bg-background px-2.5 py-1 text-xs font-bold text-foreground border border-border shadow-2xs">
                                ⏳ {daysRemaining} Day{daysRemaining === 1 ? "" : "s"} Total Validity
                                {effectiveExpiryDate ? ` · Valid until ${effectiveExpiryDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` : ""}
                              </span>
                            ) : daysExpiredAgo !== null ? (
                              <span className="rounded-lg bg-rose/20 px-2.5 py-1 text-xs font-bold text-rose border border-rose/40">
                                Ended {daysExpiredAgo} day{daysExpiredAgo === 1 ? "" : "s"} ago ({effectiveExpiryDate ? effectiveExpiryDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : ""})
                              </span>
                            ) : isAdminExtended ? (
                              <span className="rounded-lg bg-tealdeep/15 px-2.5 py-1 text-xs font-bold text-tealdeep border border-tealdeep/30">
                                ✓ Admin Extended
                              </span>
                            ) : isLifetimeActive ? (
                              <span className="rounded-lg bg-tealdeep/15 px-2.5 py-1 text-xs font-bold text-tealdeep border border-tealdeep/30">
                                ✓ No expiration date
                              </span>
                            ) : null}
                            {/* LAST TRANSACTION NOTE */}
                            {latestQueuedSub?.referralCodeUsed && (
                              <span className="rounded-md bg-background/80 px-2 py-0.5 text-[11px] font-mono text-muted-foreground border border-border">
                                Coupon: {latestQueuedSub.referralCodeUsed}
                              </span>
                            )}
                          </div>

                          {/* QUICK PLAN CHANGER / EXTENDER BUTTONS */}
                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <span className="text-[11px] text-muted-foreground font-semibold mr-0.5">Quick Plan:</span>
                            <button
                              type="button"
                              onClick={() => handleGrantTrial(c)}
                              className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-800 dark:text-sky-300 text-xs font-bold border border-sky-500/30 transition-colors cursor-pointer"
                              title="Grant 3-day free trial"
                            >
                              +3d Trial
                            </button>
                            <button
                              type="button"
                              onClick={() => handleActivatePass(c, "1m", "1 Month")}
                              className="px-2.5 py-1 rounded-lg bg-tealdeep/15 hover:bg-tealdeep/25 text-tealdeep text-xs font-bold border border-tealdeep/30 transition-colors cursor-pointer"
                              title="Activate 1 Month subscription"
                            >
                              +1M
                            </button>
                            <button
                              type="button"
                              onClick={() => handleActivatePass(c, "3m", "3 Months")}
                              className="px-2.5 py-1 rounded-lg bg-saffrontint hover:bg-primary/25 text-saffrondeep text-xs font-bold border border-primary/30 transition-colors cursor-pointer"
                              title="Activate 3 Months subscription"
                            >
                              +3M
                            </button>
                            <button
                              type="button"
                              onClick={() => handleActivatePass(c, "6m", "6 Months")}
                              className="px-2.5 py-1 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 text-purple-700 dark:text-purple-300 text-xs font-bold border border-purple-500/30 transition-colors cursor-pointer"
                              title="Activate 6 Months subscription"
                            >
                              +6M
                            </button>
                            <button
                              type="button"
                              onClick={() => handleActivatePass(c, "1y", "1 Year")}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-bold border border-emerald-500/30 transition-colors cursor-pointer"
                              title="Activate 1 Year subscription"
                            >
                              +1Y
                            </button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            );
          })()}
        </div>
      ) : null}

      {/* ── TAB 2: DISCOUNT & REFERRAL CODES ────────────────────────────── */}
      {tab === "Discount Codes" ? (
        <div className="mt-5 space-y-6">
          
          {/* CREATE CODE CARD */}
          <Card className="p-6 border border-border/90 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex size-9 items-center justify-center rounded-xl bg-tealdeep/10 text-tealdeep">
                <Tag className="size-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold">Create Referral / Discount Code</h2>
                <p className="text-xs text-muted-foreground">
                  Create promo codes for today or schedule them for a future single day or date range. Scheduled codes auto-activate when their date arrives.
                </p>
              </div>
            </div>

            <div className="space-y-4">
              {/* CODE NAME & DISCOUNT PERCENTAGE */}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Code Name / Identifier" hint="Unique promo coupon code">
                  <div className="flex gap-2">
                    <TextInput
                      value={newCodeName}
                      onChange={(e) => setNewCodeName(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                      placeholder="e.g. DIWALI50, VIPCREATOR"
                      className="font-mono uppercase tracking-wider font-semibold"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={generateRandomCode}
                      className="shrink-0 text-xs flex items-center gap-1.5 ring-1 ring-border"
                    >
                      <Sparkles className="size-3.5 text-saffrondeep" />
                      Generate
                    </Button>
                  </div>
                </Field>

                <Field label="Discount Percentage (%)" hint="Enter 100 for 100% Free Pass (₹0)">
                  <div className="relative">
                    <TextInput
                      type="number"
                      min={1}
                      max={100}
                      value={discountPercent}
                      onChange={(e) => setDiscountPercent(Number(e.target.value))}
                      placeholder="e.g. 20, 50, 100"
                      className="font-mono pr-8"
                    />
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-xs font-semibold text-muted-foreground">
                      %
                    </div>
                  </div>
                </Field>
              </div>

              {/* SCHEDULE & VALIDITY SETTINGS (STREAMLINED) */}
              <div className="rounded-2xl border border-border/80 bg-secondary/25 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Calendar className="size-3.5 text-saffrondeep" />
                    <span>Validity &amp; Scheduling</span>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    Select dates or type days — auto-activates &amp; auto-deactivates
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Start Date (Valid From)" hint="Defaults to today, or pick future date">
                    <DatePicker
                      value={startDate}
                      minDate={getTodayStr()}
                      onChange={(val) => {
                        if (!val) return;
                        setStartDate(val);
                        const startObj = new Date(val + "T00:00:00");
                        const newEndObj = new Date(startObj.getTime() + Math.max(0, validityDays - 1) * 86400000);
                        setEndDate(formatDateToInput(newEndObj));
                      }}
                      placeholder="Select start date"
                    />
                  </Field>

                  <Field label="End Date (Valid Until)" hint="Last valid day">
                    <DatePicker
                      value={endDate}
                      minDate={startDate || getTodayStr()}
                      onChange={(val) => {
                        if (!val) return;
                        setEndDate(val);
                        const diffMs = new Date(val + "T23:59:59").getTime() - new Date(startDate + "T00:00:00").getTime();
                        const calculatedDays = Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
                        setValidityDays(calculatedDays);
                      }}
                      placeholder="Select end date"
                    />
                  </Field>

                  <Field label="Duration (Days)" hint="Or type number of days">
                    <div className="relative">
                      <TextInput
                        type="number"
                        min={1}
                        max={365}
                        value={validityDays}
                        onChange={(e) => {
                          const days = Math.max(1, Number(e.target.value));
                          setValidityDays(days);
                          const startObj = new Date(startDate + "T00:00:00");
                          const newEndObj = new Date(startObj.getTime() + Math.max(0, days - 1) * 86400000);
                          setEndDate(formatDateToInput(newEndObj));
                        }}
                        placeholder="Days (e.g. 7)"
                        className="font-mono pr-14"
                      />
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-xs font-semibold text-muted-foreground">
                        Days
                      </div>
                    </div>
                  </Field>
                </div>

                {/* Smart Live Preview Alert */}
                {(() => {
                  const isFuture = new Date(startDate + "T00:00:00").getTime() > Date.now();
                  const isSingleDay = startDate === endDate;
                  const startFormatted = new Date(startDate + "T00:00:00").toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  });
                  const endFormatted = new Date(endDate + "T23:59:59").toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  });

                  if (isFuture) {
                    return (
                      <div className="rounded-xl bg-sky-500/10 border border-sky-500/20 p-2.5 text-xs text-sky-700 dark:text-sky-300 flex items-center gap-2">
                        <Clock className="size-3.5 shrink-0" />
                        <span>
                          {isSingleDay ? (
                            <>
                              🎯 <strong>Scheduled (Single Day)</strong>: Will automatically activate on{" "}
                              <strong>{startFormatted}</strong> (1 Day).
                            </>
                          ) : (
                            <>
                              🗓️ <strong>Scheduled (Date Range)</strong>: Will automatically activate on{" "}
                              <strong>{startFormatted}</strong> and deactivate after <strong>{endFormatted}</strong> ({validityDays} Day{validityDays > 1 ? "s" : ""}).
                            </>
                          )}
                          {" "}Saved in dashboard for future reactivation.
                        </span>
                      </div>
                    );
                  }

                  return (
                    <div className="rounded-xl bg-tealdeep/10 border border-tealdeep/20 p-2.5 text-xs text-tealdeep flex items-center gap-2">
                      <Sparkles className="size-3.5 shrink-0" />
                      <span>
                        ⚡ <strong>Active immediately</strong>: Valid from today until{" "}
                        <strong>{endFormatted}</strong> ({validityDays} Day{validityDays > 1 ? "s" : ""}). Deactivates after {endFormatted} without expiring permanently.
                      </span>
                    </div>
                  );
                })()}
              </div>

              {/* APPLICABLE SUBSCRIPTION PLANS */}
              <div className="rounded-2xl border border-border/80 bg-secondary/30 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Layers className="size-3.5 text-saffrondeep" />
                    <span>Applicable Subscription Plans</span>
                    <span className="text-muted-foreground font-normal">
                      ({selectedApplicablePlans.length} selected)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={selectAllPlans}
                      className="text-[11px] font-semibold text-saffrondeep hover:underline"
                    >
                      Select All
                    </button>
                    <span className="text-muted-foreground/50">·</span>
                    <button
                      type="button"
                      onClick={clearAllPlans}
                      className="text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {PLANS.map((plan) => {
                    const isSelected = selectedApplicablePlans.includes(plan.id);
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        onClick={() => togglePlanSelection(plan.id)}
                        className={`flex flex-col items-start p-2.5 rounded-xl border text-left transition-all ${
                          isSelected
                            ? "border-tealdeep bg-tealdeep/10 text-foreground ring-1 ring-tealdeep/40 shadow-2xs"
                            : "border-border bg-background/60 text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="text-xs font-bold">{plan.duration}</span>
                          <span
                            className={`size-4 rounded-full flex items-center justify-center text-[10px] ${
                              isSelected
                                ? "bg-tealdeep text-white"
                                : "border border-border text-transparent"
                            }`}
                          >
                            ✓
                          </span>
                        </div>
                        <span className="text-[11px] text-muted-foreground mt-0.5">
                          {plan.duration} · ₹{plan.price}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {selectedApplicablePlans.length === 0 && (
                  <p className="text-[11px] text-rose font-medium">
                    ⚠️ Please select at least one plan for this promo code to be redeemable.
                  </p>
                )}
              </div>

              {/* RESTRICT TO SPECIFIC CREATOR (OPTIONAL) */}
              <div className="rounded-2xl border border-border/80 bg-secondary/30 p-4 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <UserCheck className="size-3.5 text-saffrondeep" />
                  <span>Restrict to Specific Creator (Optional)</span>
                </div>
                <p className="text-[11px] text-muted-foreground -mt-1">
                  Leave blank to allow any registered creator to use this code. Fill in email or phone to lock this code exclusively to one creator.
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Allowed Email Address" hint="Creator must be logged in with this email">
                    <div className="relative">
                      <TextInput
                        type="email"
                        value={targetEmailInput}
                        onChange={(e) => setTargetEmailInput(e.target.value)}
                        placeholder="e.g. creator@example.com"
                        className="pl-8"
                      />
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 text-muted-foreground">
                        <Mail className="size-3.5" />
                      </div>
                    </div>
                  </Field>

                  <Field label="Allowed Phone Number" hint="Creator profile contact must match">
                    <div className="relative">
                      <TextInput
                        type="tel"
                        value={targetPhoneInput}
                        onChange={(e) => setTargetPhoneInput(e.target.value)}
                        placeholder="e.g. 9876543210"
                        className="pl-8 font-mono"
                      />
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-2.5 text-muted-foreground">
                        <Phone className="size-3.5" />
                      </div>
                    </div>
                  </Field>
                </div>
              </div>

              {/* MAX REDEMPTIONS & NOTES */}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Max Redemptions (Optional)" hint="Leave empty for unlimited">
                  <TextInput
                    type="number"
                    min={1}
                    value={maxUsesInput}
                    onChange={(e) => setMaxUsesInput(e.target.value)}
                    placeholder="e.g. 50"
                    className="font-mono"
                  />
                </Field>

                <Field label="Notes / Campaign Tag (Optional)" hint="For admin reference only">
                  <TextInput
                    value={notesInput}
                    onChange={(e) => setNotesInput(e.target.value)}
                    placeholder="e.g. Special partnership / Bangalore bloggers"
                  />
                </Field>
              </div>

              {createError && (
                <div className="rounded-xl bg-rose/10 border border-rose/30 p-3 text-xs font-medium text-rose flex items-center gap-2">
                  <AlertCircle className="size-4 shrink-0" />
                  <span>{createError}</span>
                </div>
              )}

              {createSuccess && (
                <div className="rounded-xl bg-accent/15 border border-accent/30 p-3 text-xs font-medium text-tealdeep flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0" />
                  <span>{createSuccess}</span>
                </div>
              )}

              <Button
                variant="ink"
                onClick={handleCreateCode}
                disabled={creatingCode}
                className="w-full sm:w-auto justify-center px-6 py-2.5 font-semibold flex items-center gap-2"
              >
                <Plus className="size-4" />
                {creatingCode ? "Saving Code..." : "Save Discount Code"}
              </Button>
            </div>
          </Card>

          {/* LIST OF CREATED CODES */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <span>Active &amp; Scheduled Discount Codes</span>
                <span className="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground font-mono">
                  {discountCodes.length}
                </span>
              </h2>
              <button
                type="button"
                onClick={loadDiscountCodes}
                className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
              >
                <RefreshCw className={`size-3.5 ${loadingCodes ? "animate-spin" : ""}`} />
                Refresh
              </button>
            </div>

            {loadingCodes ? (
              <div className="flex justify-center p-8">
                <div className="size-6 animate-spin rounded-full border-2 border-border border-t-foreground" />
              </div>
            ) : discountCodes.length === 0 ? (
              <Card className="p-8 text-center text-sm text-muted-foreground">
                No discount codes created yet. Use the form above to generate your first offer!
              </Card>
            ) : (
              <div className="grid gap-3">
                {discountCodes.map((dc) => {
                  const now = Date.now();
                  const validFromTime = new Date(dc.validFrom).getTime();
                  const validUntilTime = new Date(dc.validUntil).getTime();
                  
                  const isScheduled = now < validFromTime && dc.isActive;
                  const isActiveNow = now >= validFromTime && now <= validUntilTime && dc.isActive;
                  const isEnded = now > validUntilTime;
                  const isManuallyDeactivated = !dc.isActive && !isEnded;
                  const isLimitReached = dc.maxUses != null && dc.usageCount >= dc.maxUses;

                  const applicablePlans = dc.applicablePlans || [];
                  const isTargeted = Boolean(dc.targetEmail || dc.targetPhone);

                  return (
                    <Card key={dc.id} className="p-4.5 border border-border/80">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-2 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-base font-bold tracking-wider text-foreground">
                              {dc.code}
                            </span>
                            
                            <span className="rounded-full bg-tealdeep/15 text-tealdeep px-2.5 py-0.5 text-xs font-bold">
                              {dc.discountPercent === 100
                                ? "100% (Free Pass)"
                                : `${dc.discountPercent}% OFF`}
                            </span>

                            {isActiveNow ? (
                              <span className="rounded-full bg-accent/25 text-tealdeep px-2.5 py-0.5 text-[11px] font-bold flex items-center gap-1.5">
                                <span className="size-1.5 rounded-full bg-tealdeep animate-pulse" />
                                Active Now
                              </span>
                            ) : isScheduled ? (
                              <span className="rounded-full bg-sky-500/15 text-sky-700 dark:text-sky-300 px-2.5 py-0.5 text-[11px] font-bold flex items-center gap-1">
                                <Clock className="size-3" />
                                Scheduled (Starts {new Date(dc.validFrom).toLocaleDateString("en-IN", { month: "short", day: "numeric" })})
                              </span>
                            ) : isEnded ? (
                              <span className="rounded-full bg-secondary text-muted-foreground px-2.5 py-0.5 text-[11px] font-medium">
                                Deactivated (Period Ended)
                              </span>
                            ) : isLimitReached ? (
                              <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 px-2.5 py-0.5 text-[11px] font-semibold">
                                Limit Reached
                              </span>
                            ) : isManuallyDeactivated ? (
                              <span className="rounded-full bg-secondary text-muted-foreground px-2.5 py-0.5 text-[11px] font-medium">
                                Deactivated
                              </span>
                            ) : (
                              <span className="rounded-full bg-muted text-muted-foreground px-2.5 py-0.5 text-[11px] font-bold">
                                Inactive
                              </span>
                            )}

                            {isTargeted ? (
                              <span className="rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-400 px-2 py-0.5 text-[11px] font-semibold flex items-center gap-1">
                                <UserCheck className="size-3" />
                                Restricted
                              </span>
                            ) : (
                              <span className="rounded-full bg-secondary text-muted-foreground px-2 py-0.5 text-[11px] font-semibold flex items-center gap-1">
                                <Globe className="size-3" />
                                All Creators
                              </span>
                            )}
                          </div>

                          {/* APPLICABLE PLANS BADGES */}
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="text-muted-foreground flex items-center gap-1 text-[11px]">
                              <Layers className="size-3 text-muted-foreground" />
                              Plans:
                            </span>
                            {applicablePlans.length === 0 || applicablePlans.includes("all") ? (
                              <span className="rounded-md bg-secondary/80 px-1.5 py-0.5 text-[11px] font-medium text-foreground">
                                All Plans
                              </span>
                            ) : (
                              applicablePlans.map((pId) => {
                                const matched = PLANS.find((p) => p.id === pId);
                                return (
                                  <span
                                    key={pId}
                                    className="rounded-md bg-secondary px-1.5 py-0.5 text-[11px] font-medium text-foreground"
                                  >
                                    {matched ? matched.duration : pId}
                                  </span>
                                );
                              })
                            )}
                          </div>

                          {/* TARGET CREATOR RESTRICTIONS */}
                          {isTargeted && (
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-amber-800 dark:text-amber-300 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
                              {dc.targetEmail && (
                                <span className="flex items-center gap-1">
                                  <Mail className="size-3" />
                                  <span>{dc.targetEmail}</span>
                                </span>
                              )}
                              {dc.targetPhone && (
                                <span className="flex items-center gap-1">
                                  <Phone className="size-3" />
                                  <span>{dc.targetPhone}</span>
                                </span>
                              )}
                            </div>
                          )}

                          <div className="text-xs text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 items-center">
                            <span className="flex items-center gap-1">
                              <Calendar className="size-3" />
                              <span>
                                {new Date(dc.validFrom).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                {" → "}
                                {new Date(dc.validUntil).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                {" "}
                                <strong className="text-foreground font-semibold">({dc.validityDays} Day{dc.validityDays > 1 ? "s" : ""})</strong>
                              </span>
                            </span>
                            <span>·</span>
                            <span>
                              Used: <strong>{dc.usageCount} time{dc.usageCount !== 1 ? "s" : ""}</strong>
                              {dc.maxUses != null ? ` / ${dc.maxUses} max` : " (Unlimited)"}
                            </span>
                            {dc.notes && (
                              <>
                                <span>·</span>
                                <span className="italic text-foreground/80">{dc.notes}</span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* ACTION BUTTONS */}
                        <div className="flex flex-wrap items-center gap-2">
                          {/* VIEW REFERRER ATTRIBUTION */}
                          <Button
                            variant="ghost"
                            className="px-3 py-1.5 text-xs flex items-center gap-1.5 ring-1 ring-emerald-500/40 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/10 font-bold bg-emerald-500/5"
                            onClick={() => {
                              setSelectedAttributionCode(dc.code);
                              setAttributionModalCode(dc);
                            }}
                            title="View which creators referred these code redemptions"
                          >
                            <Users className="size-3.5 text-emerald-600" />
                            <span>Referrers ({dc.usageCount})</span>
                          </Button>

                          {/* EDIT CODE */}
                          <Button
                            variant="ghost"
                            className="px-3 py-1.5 text-xs flex items-center gap-1.5 ring-1 ring-border text-foreground hover:bg-secondary"
                            onClick={() => handleOpenEdit(dc)}
                          >
                            <Pencil className="size-3 text-saffrondeep" />
                            <span>Edit</span>
                          </Button>

                          {/* COPY CODE */}
                          <Button
                            variant="ghost"
                            className="px-3 py-1.5 text-xs flex items-center gap-1 ring-1 ring-border"
                            onClick={() => handleCopyCode(dc.code)}
                          >
                            {copiedCode === dc.code ? (
                              <>
                                <Check className="size-3.5 text-tealdeep" />
                                <span className="text-tealdeep font-semibold">Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="size-3.5" />
                                <span>Copy Code</span>
                              </>
                            )}
                          </Button>

                          {/* TOGGLE ACTIVE / DEACTIVATE */}
                          <Button
                            variant="ghost"
                            className={`px-3 py-1.5 text-xs ${
                              dc.isActive ? "text-muted-foreground hover:text-foreground" : "text-tealdeep font-semibold hover:bg-tealdeep/10"
                            }`}
                            onClick={() => handleToggleCode(dc.id, dc.isActive)}
                          >
                            {dc.isActive ? "Deactivate" : "Activate"}
                          </Button>

                          {/* DELETE */}
                          <Button
                            variant="ghost"
                            className="px-2.5 py-1.5 text-xs text-rose hover:bg-rose/10"
                            onClick={() => handleDeleteCode(dc.id, dc.code)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── CAMPAIGN REFERRAL ATTRIBUTION MATRIX ────────────────────── */}
          <Card className="p-6 border border-emerald-500/30 bg-emerald-500/[0.02] shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border/80">
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shadow-2xs">
                  <Users className="size-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-foreground">Promo Code × Referrer Attribution Matrix</h2>
                  <p className="text-xs text-muted-foreground">
                    Track exactly which referring creators brought subscribers who redeemed each promo or 100% OFF pass.
                  </p>
                </div>
              </div>

              {/* PROMO CODE SELECTOR DROPDOWN */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground shrink-0">Filter by Code:</span>
                <select
                  value={selectedAttributionCode}
                  onChange={(e) => setSelectedAttributionCode(e.target.value)}
                  className="rounded-xl bg-background px-3 py-1.5 text-xs font-bold font-mono ring-1 ring-border focus:ring-2 focus:ring-primary focus:outline-hidden"
                >
                  <option value="all">All Promo Codes Combined</option>
                  {discountCodes.map((dc) => (
                    <option key={dc.id} value={dc.code}>
                      {dc.code} ({dc.discountPercent}% OFF) · {dc.usageCount} uses
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* ATTRIBUTION CALCULATIONS & BREAKDOWN */}
            {(() => {
              // 1. Filter relevant subscriptions matching selected code (or all promo codes)
              const matchingSubs = subscriptions.filter((s) => {
                if (!s.referralCodeUsed) return false;
                const codeUsed = s.referralCodeUsed.trim().toUpperCase();
                if (selectedAttributionCode === "all") {
                  return discountCodes.some((dc) => dc.code.toUpperCase() === codeUsed);
                }
                return codeUsed === selectedAttributionCode.toUpperCase();
              });

              if (matchingSubs.length === 0) {
                return (
                  <div className="p-8 text-center text-sm text-muted-foreground">
                    <p className="font-medium text-foreground">No promo code redemptions recorded for this selection yet.</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      When a creator subscribes using a discount code, this matrix will automatically map who referred them.
                    </p>
                  </div>
                );
              }

              // 2. Group redemptions by Referrer ID (or 'organic' for direct signups)
              type ReferrerAttributionGroup = {
                referrerId: string;
                referrer: Creator | null;
                isOrganic: boolean;
                redemptionsCount: number;
                totalRevenue: number;
                creators: Array<{
                  creator: Creator | null;
                  creatorId: string;
                  sub: typeof matchingSubs[0];
                  code: string;
                }>;
              };

              const groupsMap = new Map<string, ReferrerAttributionGroup>();

              matchingSubs.forEach((s) => {
                const creator = creators.find((c) => c.id === s.creatorId) || null;
                const referrerId = creator?.referredBy?.trim() || "organic";
                const isOrganic = referrerId === "organic";
                const referrer = !isOrganic ? (creators.find((c) => c.id === referrerId) || null) : null;

                if (!groupsMap.has(referrerId)) {
                  groupsMap.set(referrerId, {
                    referrerId,
                    referrer,
                    isOrganic,
                    redemptionsCount: 0,
                    totalRevenue: 0,
                    creators: [],
                  });
                }

                const group = groupsMap.get(referrerId)!;
                group.redemptionsCount += 1;
                group.totalRevenue += s.price || 0;
                group.creators.push({
                  creator,
                  creatorId: s.creatorId,
                  sub: s,
                  code: s.referralCodeUsed || "",
                });
              });

              const groups = Array.from(groupsMap.values()).sort((a, b) => b.redemptionsCount - a.redemptionsCount);
              const totalRedemptions = matchingSubs.length;
              const referredRedemptions = groups.filter((g) => !g.isOrganic).reduce((sum, g) => sum + g.redemptionsCount, 0);
              const organicRedemptions = groups.find((g) => g.isOrganic)?.redemptionsCount || 0;

              return (
                <div className="space-y-5 pt-4">
                  {/* SUMMARY STATS TILES */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl bg-background border border-border p-3.5 shadow-2xs">
                      <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider">Total Code Redemptions</span>
                      <p className="text-2xl font-bold text-foreground mt-0.5">{totalRedemptions}</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">Across selected campaign filter</p>
                    </div>

                    <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 shadow-2xs">
                      <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider">Referred by Creators</span>
                      <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
                        {referredRedemptions} <span className="text-xs font-normal text-muted-foreground">({Math.round((referredRedemptions / totalRedemptions) * 100)}%)</span>
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">Joined via personal referral links</p>
                    </div>

                    <div className="rounded-xl bg-sky-500/10 border border-sky-500/30 p-3.5 shadow-2xs">
                      <span className="text-[11px] font-bold text-sky-800 dark:text-sky-300 uppercase tracking-wider">Direct / Organic</span>
                      <p className="text-2xl font-bold text-sky-700 dark:text-sky-400 mt-0.5">
                        {organicRedemptions} <span className="text-xs font-normal text-muted-foreground">({Math.round((organicRedemptions / totalRedemptions) * 100)}%)</span>
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">Used code without referral link</p>
                    </div>
                  </div>

                  {/* REFERRER PERFORMANCE LEADERBOARD TABLE */}
                  <div className="space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Award className="size-3.5 text-saffrondeep" />
                      <span>Referrer Breakdown Leaderboard</span>
                    </h3>

                    <div className="grid gap-3">
                      {groups.map((g) => {
                        const isExpanded = expandedReferrerId === g.referrerId;
                        const percentOfTotal = Math.round((g.redemptionsCount / totalRedemptions) * 100);

                        const refPhone = (g.referrer?.contact?.phone || "").replace(/[^0-9]/g, "");
                        const refWaNumber = refPhone.length === 10 ? `91${refPhone}` : refPhone;
                        const refWaMsg = `Hi ${g.referrer?.name || "there"}, amazing news! ${g.redemptionsCount} creators have signed up and redeemed passes using your referral link on Influencer Dhundo! Thank you for sharing!`;
                        const refWaUrl = refWaNumber ? `https://wa.me/${refWaNumber}?text=${encodeURIComponent(refWaMsg)}` : null;

                        return (
                          <div
                            key={g.referrerId}
                            className={`rounded-2xl border transition-all ${
                              g.isOrganic
                                ? "bg-secondary/40 border-border"
                                : "bg-background border-emerald-500/30 hover:border-emerald-500/50"
                            }`}
                          >
                            {/* GROUP HEADER ROW */}
                            <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                {g.isOrganic ? (
                                  <div className="size-10 rounded-xl bg-secondary border border-border flex items-center justify-center text-muted-foreground shrink-0">
                                    <Globe className="size-5" />
                                  </div>
                                ) : g.referrer?.photo ? (
                                  <img
                                    src={g.referrer.photo}
                                    alt={g.referrer.name}
                                    className="size-10 rounded-xl object-cover ring-1 ring-border shrink-0"
                                  />
                                ) : (
                                  <div className="size-10 rounded-xl bg-saffrontint text-saffrondeep border border-primary/20 flex items-center justify-center font-bold text-sm shrink-0">
                                    {(g.referrer?.name || g.referrerId).slice(0, 2).toUpperCase()}
                                  </div>
                                )}

                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <h4 className="text-sm font-bold text-foreground">
                                      {g.isOrganic
                                        ? "Direct / Organic (No Referral Link)"
                                        : g.referrer?.name || `Creator: ${g.referrerId}`}
                                    </h4>
                                    {!g.isOrganic && g.referrer?.referralCode && (
                                      <span className="font-mono text-[11px] bg-secondary px-2 py-0.5 rounded-md font-semibold text-muted-foreground border border-border">
                                        {g.referrer.referralCode}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-xs text-muted-foreground mt-0.5">
                                    {g.isOrganic
                                      ? "Creators entered the promo code directly without clicking a creator's link"
                                      : [g.referrer?.city, g.referrer?.instagram, g.referrer?.contact?.phone].filter(Boolean).join(" · ")}
                                  </p>
                                </div>
                              </div>

                              {/* STATS & DRILL-DOWN TOGGLE */}
                              <div className="flex items-center gap-3 shrink-0 self-end md:self-center">
                                <div className="text-right">
                                  <span className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                                    {g.redemptionsCount} Creator{g.redemptionsCount === 1 ? "" : "s"}
                                  </span>
                                  <div className="flex items-center gap-1.5 justify-end text-[11px] text-muted-foreground">
                                    <div className="w-16 h-1.5 bg-secondary rounded-full overflow-hidden border border-border/60">
                                      <div
                                        className="h-full bg-emerald-500 rounded-full"
                                        style={{ width: `${percentOfTotal}%` }}
                                      />
                                    </div>
                                    <span>{percentOfTotal}%</span>
                                  </div>
                                </div>

                                {/* 1-CLICK WHATSAPP TO REFERRER */}
                                {refWaUrl && (
                                  <a
                                    href={refWaUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 px-3 py-1.5 text-xs font-bold hover:bg-emerald-500/25 transition-colors"
                                    title="Send update on WhatsApp to this referrer"
                                  >
                                    <MessageSquare className="size-3.5" />
                                    <span>WhatsApp Referrer</span>
                                  </a>
                                )}

                                {/* TOGGLE DRILLDOWN */}
                                <button
                                  type="button"
                                  onClick={() => setExpandedReferrerId(isExpanded ? null : g.referrerId)}
                                  className="px-3 py-1.5 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold border border-border transition-colors cursor-pointer"
                                >
                                  {isExpanded ? "Hide Details ▲" : "View Creators ▼"}
                                </button>
                              </div>
                            </div>

                            {/* EXPANDED DRILLDOWN OF INDIVIDUAL REFERRED CREATORS */}
                            {isExpanded && (
                              <div className="border-t border-border/80 bg-secondary/15 p-4 rounded-b-2xl space-y-2">
                                <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground mb-2">
                                  <span>Referred Creator Profile</span>
                                  <span>Plan &amp; Code Used</span>
                                </div>

                                <div className="grid gap-2">
                                  {g.creators.map((item, idx) => {
                                    const c = item.creator;
                                    const cPhone = (c?.contact?.phone || "").replace(/[^0-9]/g, "");
                                    const cWa = cPhone.length === 10 ? `91${cPhone}` : cPhone;
                                    const cWaMsg = `Hi ${c?.name || "there"}, welcome to Influencer Dhundo! Saw you activated your pass via ${g.referrer?.name || "a referral"}. Let us know if you need any help with brand collaborations!`;
                                    const cWaUrl = cWa ? `https://wa.me/${cWa}?text=${encodeURIComponent(cWaMsg)}` : null;

                                    return (
                                      <div
                                        key={item.creatorId + idx}
                                        className="flex items-center justify-between p-2.5 rounded-xl bg-background border border-border text-xs gap-3"
                                      >
                                        <div className="flex items-center gap-2.5 min-w-0">
                                          {c?.photo ? (
                                            <img
                                              src={c.photo}
                                              alt={c.name}
                                              className="size-7 rounded-lg object-cover ring-1 ring-border shrink-0"
                                            />
                                          ) : (
                                            <div className="size-7 rounded-lg bg-secondary flex items-center justify-center text-[10px] font-bold shrink-0">
                                              {(c?.name || item.creatorId).slice(0, 2).toUpperCase()}
                                            </div>
                                          )}
                                          <div className="min-w-0">
                                            <div className="flex items-center gap-1.5">
                                              <span className="font-bold text-foreground truncate">
                                                {c?.name || item.creatorId}
                                              </span>
                                              {c?.instagram && (
                                                <span className="text-tealdeep font-mono text-[11px]">
                                                  {c.instagram}
                                                </span>
                                              )}
                                            </div>
                                            <span className="text-[11px] text-muted-foreground">
                                              {[c?.locality, c?.city, c?.contact?.phone].filter(Boolean).join(" · ") || "No phone"}
                                            </span>
                                          </div>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                          <span className="font-mono font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                                            {item.sub.duration} {item.sub.price === 0 ? "(Free Pass)" : `(₹${item.sub.price})`}
                                          </span>
                                          <span className="font-mono text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">
                                            Code: {item.code}
                                          </span>

                                          {cWaUrl && (
                                            <a
                                              href={cWaUrl}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="text-emerald-700 hover:text-emerald-800 p-1 hover:bg-emerald-500/10 rounded"
                                              title="WhatsApp this creator"
                                            >
                                              <MessageSquare className="size-3.5" />
                                            </a>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}
          </Card>

          {/* EDIT DISCOUNT CODE MODAL */}
          {editingCode && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
              <div
                className="fixed inset-0"
                onClick={() => !savingEdit && setEditingCode(null)}
              />
              <Card className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-border bg-card">
                <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
                  <div className="flex items-center gap-2">
                    <div className="flex size-8 items-center justify-center rounded-xl bg-saffrontint text-saffrondeep">
                      <Pencil className="size-4" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-foreground">Edit Discount Code</h3>
                      <p className="text-xs text-muted-foreground">
                        Update code details, discount rate, schedule dates, or active status.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => !savingEdit && setEditingCode(null)}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                <div className="space-y-4">
                  {/* CODE NAME & ACTIVE TOGGLE */}
                  <div className="grid gap-4 sm:grid-cols-2 items-center">
                    <Field label="Code Name">
                      <TextInput
                        value={editCodeName}
                        onChange={(e) => setEditCodeName(e.target.value.toUpperCase().replace(/\s+/g, ""))}
                        placeholder="e.g. SAVE50"
                        className="font-mono uppercase font-bold tracking-wider"
                      />
                    </Field>

                    <Field label="Code Status">
                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditIsActive(!editIsActive)}
                          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                            editIsActive
                              ? "bg-tealdeep/15 border-tealdeep text-tealdeep"
                              : "bg-secondary border-border text-muted-foreground"
                          }`}
                        >
                          <span
                            className={`size-2.5 rounded-full ${
                              editIsActive ? "bg-tealdeep animate-pulse" : "bg-muted-foreground"
                            }`}
                          />
                          <span>{editIsActive ? "Active / Enabled" : "Deactivated"}</span>
                        </button>
                        <span className="text-[11px] text-muted-foreground">
                          {editIsActive ? "Code can be used when schedule window allows" : "Code is temporarily disabled"}
                        </span>
                      </div>
                    </Field>
                  </div>

                  {/* DISCOUNT PERCENTAGE */}
                  <Field label="Discount Percentage (%)" hint="Enter 100 for 100% Free Pass">
                    <div className="relative">
                      <TextInput
                        type="number"
                        min={1}
                        max={100}
                        value={editDiscountPercent}
                        onChange={(e) => setEditDiscountPercent(Number(e.target.value))}
                        className="font-mono pr-8"
                      />
                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-xs font-semibold text-muted-foreground">
                        %
                      </div>
                    </div>
                  </Field>

                  {/* VALIDITY & SCHEDULING (STREAMLINED) */}
                  <div className="rounded-2xl border border-border/80 bg-secondary/25 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                        <Calendar className="size-3.5 text-saffrondeep" />
                        <span>Validity &amp; Scheduling</span>
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        Select dates or type days
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <Field label="Start Date (Valid From)" hint="Pick today or future date">
                        <DatePicker
                          value={editStartDate}
                          minDate={getTodayStr()}
                          onChange={(val) => {
                            if (!val) return;
                            setEditStartDate(val);
                            const startObj = new Date(val + "T00:00:00");
                            const newEndObj = new Date(startObj.getTime() + Math.max(0, editValidityDays - 1) * 86400000);
                            setEditEndDate(formatDateToInput(newEndObj));
                          }}
                          placeholder="Select start date"
                        />
                      </Field>

                      <Field label="End Date (Valid Until)" hint="Last valid day">
                        <DatePicker
                          value={editEndDate}
                          minDate={editStartDate || getTodayStr()}
                          onChange={(val) => {
                            if (!val) return;
                            setEditEndDate(val);
                            const diffMs = new Date(val + "T23:59:59").getTime() - new Date(editStartDate + "T00:00:00").getTime();
                            const calculatedDays = Math.max(1, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
                            setEditValidityDays(calculatedDays);
                          }}
                          placeholder="Select end date"
                        />
                      </Field>

                      <Field label="Duration (Days)" hint="Or type number of days">
                        <div className="relative">
                          <TextInput
                            type="number"
                            min={1}
                            max={365}
                            value={editValidityDays}
                            onChange={(e) => {
                              const days = Math.max(1, Number(e.target.value));
                              setEditValidityDays(days);
                              const startObj = new Date(editStartDate + "T00:00:00");
                              const newEndObj = new Date(startObj.getTime() + Math.max(0, days - 1) * 86400000);
                              setEditEndDate(formatDateToInput(newEndObj));
                            }}
                            placeholder="Days"
                            className="font-mono pr-14"
                          />
                          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-xs font-semibold text-muted-foreground">
                            Days
                          </div>
                        </div>
                      </Field>
                    </div>
                  </div>

                  {/* APPLICABLE PLANS */}
                  <div className="rounded-2xl border border-border/80 bg-secondary/30 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>Applicable Subscription Plans</span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setEditApplicablePlans(PLANS.map((p) => p.id))}
                          className="text-[11px] text-saffrondeep hover:underline"
                        >
                          All
                        </button>
                        <span>·</span>
                        <button
                          type="button"
                          onClick={() => setEditApplicablePlans([])}
                          className="text-[11px] text-muted-foreground hover:text-foreground"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {PLANS.map((plan) => {
                        const isSelected = editApplicablePlans.includes(plan.id);
                        return (
                          <button
                            key={plan.id}
                            type="button"
                            onClick={() => {
                              setEditApplicablePlans((prev) =>
                                prev.includes(plan.id)
                                  ? prev.filter((p) => p !== plan.id)
                                  : [...prev, plan.id],
                              );
                            }}
                            className={`p-2 rounded-xl border text-left text-xs font-medium transition-all ${
                              isSelected
                                ? "border-tealdeep bg-tealdeep/10 text-foreground ring-1 ring-tealdeep/30"
                                : "border-border bg-background text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold">{plan.duration}</span>
                              <span className={`size-3.5 rounded-full flex items-center justify-center text-[9px] ${isSelected ? "bg-tealdeep text-white" : "border border-border"}`}>
                                {isSelected ? "✓" : ""}
                              </span>
                            </div>
                            <span className="text-[10px] text-muted-foreground">₹{plan.price}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* RESTRICT TO CREATOR (OPTIONAL) */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Allowed Email (Optional)">
                      <TextInput
                        type="email"
                        value={editTargetEmail}
                        onChange={(e) => setEditTargetEmail(e.target.value)}
                        placeholder="creator@example.com"
                      />
                    </Field>

                    <Field label="Allowed Phone (Optional)">
                      <TextInput
                        type="tel"
                        value={editTargetPhone}
                        onChange={(e) => setEditTargetPhone(e.target.value)}
                        placeholder="9876543210"
                        className="font-mono"
                      />
                    </Field>
                  </div>

                  {/* MAX USES & NOTES */}
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Max Redemptions">
                      <TextInput
                        type="number"
                        min={1}
                        value={editMaxUses}
                        onChange={(e) => setEditMaxUses(e.target.value)}
                        placeholder="Leave empty for unlimited"
                        className="font-mono"
                      />
                    </Field>

                    <Field label="Notes / Campaign Tag">
                      <TextInput
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        placeholder="Campaign details..."
                      />
                    </Field>
                  </div>

                  {editError && (
                    <div className="rounded-xl bg-rose/10 border border-rose/30 p-3 text-xs font-medium text-rose flex items-center gap-2">
                      <AlertCircle className="size-4 shrink-0" />
                      <span>{editError}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                    <Button
                      variant="ghost"
                      type="button"
                      disabled={savingEdit}
                      onClick={() => setEditingCode(null)}
                      className="px-4 py-2 text-xs"
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="ink"
                      type="button"
                      disabled={savingEdit}
                      onClick={handleSaveEdit}
                      className="px-5 py-2 text-xs font-semibold"
                    >
                      {savingEdit ? "Saving Changes..." : "Save Changes"}
                    </Button>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* DEDICATED ATTRIBUTION DRILLDOWN MODAL */}
          {attributionModalCode && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs overflow-y-auto">
              <div
                className="fixed inset-0"
                onClick={() => setAttributionModalCode(null)}
              />
              <Card className="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-border bg-card">
                <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                      <Users className="size-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                        <span>Attribution: {attributionModalCode.code}</span>
                        <span className="text-xs font-mono font-bold bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30">
                          {attributionModalCode.discountPercent}% OFF
                        </span>
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Which creators brought users who redeemed promo code <strong>{attributionModalCode.code}</strong> ({attributionModalCode.usageCount} total redemptions)
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAttributionModalCode(null)}
                    className="rounded-lg p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <X className="size-4" />
                  </button>
                </div>

                {(() => {
                  const matchingSubs = subscriptions.filter(
                    (s) => s.referralCodeUsed?.trim().toUpperCase() === attributionModalCode.code.toUpperCase()
                  );

                  if (matchingSubs.length === 0) {
                    return (
                      <div className="p-8 text-center text-sm text-muted-foreground">
                        No redemptions found for this coupon code yet.
                      </div>
                    );
                  }

                  type ReferrerAttributionGroup = {
                    referrerId: string;
                    referrer: Creator | null;
                    isOrganic: boolean;
                    redemptionsCount: number;
                    creators: Array<{
                      creator: Creator | null;
                      creatorId: string;
                      sub: typeof matchingSubs[0];
                    }>;
                  };

                  const groupsMap = new Map<string, ReferrerAttributionGroup>();

                  matchingSubs.forEach((s) => {
                    const creator = creators.find((c) => c.id === s.creatorId) || null;
                    const referrerId = creator?.referredBy?.trim() || "organic";
                    const isOrganic = referrerId === "organic";
                    const referrer = !isOrganic ? (creators.find((c) => c.id === referrerId) || null) : null;

                    if (!groupsMap.has(referrerId)) {
                      groupsMap.set(referrerId, {
                        referrerId,
                        referrer,
                        isOrganic,
                        redemptionsCount: 0,
                        creators: [],
                      });
                    }

                    const group = groupsMap.get(referrerId)!;
                    group.redemptionsCount += 1;
                    group.creators.push({
                      creator,
                      creatorId: s.creatorId,
                      sub: s,
                    });
                  });

                  const groups = Array.from(groupsMap.values()).sort((a, b) => b.redemptionsCount - a.redemptionsCount);

                  return (
                    <div className="space-y-4">
                      <div className="grid gap-3">
                        {groups.map((g) => {
                          const percentOfTotal = Math.round((g.redemptionsCount / matchingSubs.length) * 100);
                          const refPhone = (g.referrer?.contact?.phone || "").replace(/[^0-9]/g, "");
                          const refWaNumber = refPhone.length === 10 ? `91${refPhone}` : refPhone;
                          const refWaMsg = `Hi ${g.referrer?.name || "there"}, awesome! ${g.redemptionsCount} creators have signed up using your link with code ${attributionModalCode.code} on Influencer Dhundo!`;
                          const refWaUrl = refWaNumber ? `https://wa.me/${refWaNumber}?text=${encodeURIComponent(refWaMsg)}` : null;

                          return (
                            <div
                              key={g.referrerId}
                              className="rounded-2xl border border-border bg-secondary/20 p-4 space-y-3"
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                  {g.isOrganic ? (
                                    <div className="size-8 rounded-lg bg-secondary flex items-center justify-center text-muted-foreground border border-border">
                                      <Globe className="size-4" />
                                    </div>
                                  ) : (
                                    <div className="size-8 rounded-lg bg-saffrontint text-saffrondeep flex items-center justify-center font-bold text-xs">
                                      {(g.referrer?.name || g.referrerId).slice(0, 2).toUpperCase()}
                                    </div>
                                  )}
                                  <div>
                                    <p className="text-sm font-bold text-foreground">
                                      {g.isOrganic ? "Direct / Organic (No Referrer)" : g.referrer?.name || g.referrerId}
                                    </p>
                                    {!g.isOrganic && g.referrer?.contact?.phone && (
                                      <p className="text-[11px] text-muted-foreground">{g.referrer.contact.phone}</p>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                                    {g.redemptionsCount} Creator{g.redemptionsCount === 1 ? "" : "s"} ({percentOfTotal}%)
                                  </span>
                                  {refWaUrl && (
                                    <a
                                      href={refWaUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 px-2.5 py-1 text-xs font-bold hover:bg-emerald-500/25"
                                    >
                                      <MessageSquare className="size-3" />
                                      WhatsApp
                                    </a>
                                  )}
                                </div>
                              </div>

                              {/* LIST OF CREATORS */}
                              <div className="grid gap-1.5 pt-1">
                                {g.creators.map((item, idx) => {
                                  const c = item.creator;
                                  const cPhone = (c?.contact?.phone || "").replace(/[^0-9]/g, "");
                                  const cWa = cPhone.length === 10 ? `91${cPhone}` : cPhone;
                                  const cWaUrl = cWa ? `https://wa.me/${cWa}` : null;

                                  return (
                                    <div
                                      key={item.creatorId + idx}
                                      className="flex items-center justify-between p-2 rounded-lg bg-background border border-border/80 text-xs"
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className="font-semibold text-foreground truncate">
                                          {c?.name || item.creatorId}
                                        </span>
                                        {c?.instagram && (
                                          <span className="text-tealdeep font-mono text-[11px] truncate">
                                            {c.instagram}
                                          </span>
                                        )}
                                        {c?.contact?.phone && (
                                          <span className="text-muted-foreground text-[11px]">
                                            · {c.contact.phone}
                                          </span>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                                          {item.sub.duration} {item.sub.price === 0 ? "(Free)" : `(₹${item.sub.price})`}
                                        </span>
                                        {cWaUrl && (
                                          <a
                                            href={cWaUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-emerald-600 hover:text-emerald-700 p-1"
                                          >
                                            <MessageSquare className="size-3" />
                                          </a>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex justify-end pt-2 border-t border-border">
                        <Button
                          variant="ink"
                          type="button"
                          onClick={() => setAttributionModalCode(null)}
                          className="px-4 py-2 text-xs"
                        >
                          Close
                        </Button>
                      </div>
                    </div>
                  );
                })()}
              </Card>
            </div>
          )}
        </div>
      ) : null}

      {/* ── TAB 3: SUBSCRIPTIONS ────────────────────────────────────────── */}
      {tab === "Subscriptions" ? (
        <div className="mt-5 space-y-5">
          {/* SUBSCRIPTION FINANCIAL SUMMARY CARDS */}
          {(() => {
            const now = Date.now();
            const totalRevenue = subscriptions
              .filter((s) => !s.isTrial && s.planId !== "trial-3d" && (s.price || 0) > 0)
              .reduce((sum, s) => sum + (s.price || 0), 0);
            const paidSubs = subscriptions.filter((s) => !s.isTrial && s.planId !== "trial-3d" && (s.price || 0) > 0);
            const promo100Subs = subscriptions.filter((s) => !s.isTrial && s.planId !== "trial-3d" && (s.price === 0 || s.price == null));
            const trialSubs = subscriptions.filter((s) => s.isTrial || s.planId === "trial-3d");
            const activeSubs = subscriptions.filter((s) => {
              const exp = s.expiresAt ? new Date(s.expiresAt).getTime() : 0;
              return exp > now || (!s.expiresAt && s.status === "active");
            });

            return (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <Card className="p-4 bg-emerald-500/10 border-emerald-500/20">
                  <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 mb-1">
                    <span className="text-xs font-bold">Total Revenue</span>
                    <IndianRupee className="size-4" />
                  </div>
                  <p className="text-2xl font-bold text-foreground">₹{totalRevenue.toLocaleString("en-IN")}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">Across paid purchases (₹)</p>
                </Card>

                <Card className="p-4 bg-saffrontint border-primary/20">
                  <div className="flex items-center justify-between text-saffrondeep mb-1">
                    <span className="text-xs font-bold">Paid Purchases</span>
                    <CreditCard className="size-4" />
                  </div>
                  <p className="text-2xl font-bold text-foreground">{paidSubs.length}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">Real money paid (₹)</p>
                </Card>

                <Card className="p-4 bg-purple-500/10 border-purple-500/20">
                  <div className="flex items-center justify-between text-purple-600 dark:text-purple-400 mb-1">
                    <span className="text-xs font-bold">100% OFF Passes</span>
                    <Tag className="size-4" />
                  </div>
                  <p className="text-2xl font-bold text-foreground">{promo100Subs.length}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">Promo codes (₹0)</p>
                </Card>

                <Card className="p-4 bg-sky-500/10 border-sky-500/20">
                  <div className="flex items-center justify-between text-sky-600 dark:text-sky-400 mb-1">
                    <span className="text-xs font-bold">Free Trials</span>
                    <Zap className="size-4" />
                  </div>
                  <p className="text-2xl font-bold text-foreground">{trialSubs.length}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">3-Day free trials</p>
                </Card>

                <Card className="p-4 bg-tealdeep/10 border-tealdeep/20">
                  <div className="flex items-center justify-between text-tealdeep mb-1">
                    <span className="text-xs font-bold">Active Access</span>
                    <Activity className="size-4" />
                  </div>
                  <p className="text-2xl font-bold text-foreground">{activeSubs.length}</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">Currently valid access</p>
                </Card>
              </div>
            );
          })()}

          {/* SEARCH & FILTERS BAR */}
          <Card className="p-4 bg-secondary/30 border border-border/80">
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="relative flex-1">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted-foreground">
                  <Search className="size-4" />
                </div>
                <TextInput
                  value={subSearch}
                  onChange={(e) => setSubSearch(e.target.value)}
                  placeholder="Search subscriptions by creator name or ID..."
                  className="pl-10 text-xs sm:text-sm bg-background"
                />
                {subSearch && (
                  <button
                    type="button"
                    onClick={() => setSubSearch("")}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  value={subFilter}
                  onChange={(e) => setSubFilter(e.target.value as any)}
                  className="rounded-xl bg-background px-3 py-2 text-xs font-semibold ring-1 ring-border focus:ring-2 focus:ring-primary focus:outline-hidden"
                >
                  <option value="all">All Subscriptions ({subscriptions.length})</option>
                  <option value="paid">💎 Paid Plans Only (Real Money)</option>
                  <option value="promo100">🎟️ 100% OFF Passes (₹0)</option>
                  <option value="trial">⚡ 3-Day Free Trials</option>
                  <option value="active">🟢 Active Now</option>
                  <option value="queued">⏳ Queued Renewals</option>
                  <option value="expired">🔴 Expired</option>
                </select>

                {(subSearch || subFilter !== "all") && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setSubSearch("");
                      setSubFilter("all");
                    }}
                    className="text-xs text-muted-foreground hover:text-foreground px-2.5 py-2"
                  >
                    Reset
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* SUBSCRIPTION RECORDS LIST */}
          {(() => {
            const now = Date.now();
            const filteredSubs = subscriptions.filter((s) => {
              const matchedCreator = creators.find((c) => c.id === s.creatorId);
              const q = subSearch.toLowerCase().trim();
              if (q) {
                const matchName = matchedCreator?.name?.toLowerCase().includes(q);
                const matchId = s.creatorId.toLowerCase().includes(q);
                const matchPlan = s.duration?.toLowerCase().includes(q) || s.planId?.toLowerCase().includes(q);
                if (!matchName && !matchId && !matchPlan) return false;
              }

              const isQueued = s.isQueued || s.status === "queued" || new Date(s.startedAt).getTime() > now;
              const expTime = s.expiresAt ? new Date(s.expiresAt).getTime() : 0;
              const isExpired = !isQueued && expTime > 0 && expTime <= now;
              const isActive = !isQueued && !isExpired;
              const isTrial = s.isTrial || s.planId === "trial-3d";
              const isRealPaid = !isTrial && (s.price || 0) > 0;
              const isPromo100 = !isTrial && (s.price === 0 || s.price == null);

              if (subFilter === "paid" && !isRealPaid) return false;
              if (subFilter === "promo100" && !isPromo100) return false;
              if (subFilter === "trial" && !isTrial) return false;
              if (subFilter === "active" && !isActive) return false;
              if (subFilter === "queued" && !isQueued) return false;
              if (subFilter === "expired" && !isExpired) return false;

              return true;
            });

            if (filteredSubs.length === 0) {
              return (
                <Card className="p-8 text-center text-sm text-muted-foreground">
                  No subscription records found matching the filters.
                </Card>
              );
            }

            return (
              <div className="grid gap-3">
                {filteredSubs.map((s) => {
                  const matchedCreator = creators.find((c) => c.id === s.creatorId);
                  const isQueued = s.isQueued || s.status === "queued" || new Date(s.startedAt).getTime() > now;
                  const expTime = s.expiresAt ? new Date(s.expiresAt).getTime() : 0;
                  const isExpired = !isQueued && expTime > 0 && expTime <= now;
                  const isTrial = s.isTrial || s.planId === "trial-3d";
                  const isRealPaid = !isTrial && (s.price || 0) > 0;
                  const isPromo100 = !isTrial && (s.price === 0 || s.price == null);

                  const daysLeft = expTime > now ? Math.ceil((expTime - now) / (1000 * 60 * 60 * 24)) : 0;

                  return (
                    <Card key={s.id || s.startedAt + s.creatorId} className="p-4 border border-border/80 hover:border-primary/40 transition-all">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-foreground text-sm">
                              {matchedCreator?.name ?? s.creatorId}
                            </span>
                            {matchedCreator?.displayName && matchedCreator.displayName !== matchedCreator.name && (
                              <span className="text-xs text-muted-foreground">
                                ({matchedCreator.displayName})
                              </span>
                            )}

                            {/* STATUS BADGES */}
                            {isQueued ? (
                              <span
                                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold flex items-center gap-1 ${
                                  isRealPaid
                                    ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                                    : isPromo100
                                      ? "bg-purple-500/15 border-purple-500/30 text-purple-700 dark:text-purple-300"
                                      : "bg-accent/20 border-tealdeep/30 text-tealdeep"
                                }`}
                              >
                                <Clock className="size-3" />
                                Queued ({isRealPaid ? "Paid" : isPromo100 ? "100% OFF" : "Trial"} • Starts {new Date(s.startedAt).toLocaleDateString("en-IN")})
                              </span>
                            ) : isExpired ? (
                              <span className="rounded-full bg-rose/15 border border-rose/30 px-2.5 py-0.5 text-[11px] font-bold text-rose flex items-center gap-1">
                                <AlertTriangle className="size-3" />
                                Expired
                              </span>
                            ) : isTrial ? (
                              <span className="rounded-full bg-sky-500/15 border border-sky-500/30 px-2.5 py-0.5 text-[11px] font-bold text-sky-700 dark:text-sky-300 flex items-center gap-1">
                                <Zap className="size-3" />
                                Free Trial ({daysLeft}d left)
                              </span>
                            ) : isPromo100 ? (
                              <span className="rounded-full bg-purple-500/15 border border-purple-500/30 px-2.5 py-0.5 text-[11px] font-bold text-purple-700 dark:text-purple-300 flex items-center gap-1">
                                <Tag className="size-3" />
                                100% OFF Pass ({daysLeft}d left)
                              </span>
                            ) : (
                              <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                                <CheckCircle2 className="size-3" />
                                Active Paid ({daysLeft}d left)
                              </span>
                            )}
                          </div>

                          <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span>
                              Plan: <strong className="text-foreground">{s.duration}</strong>
                            </span>
                            <span>·</span>
                            <span>
                              Amount:{" "}
                              {isRealPaid ? (
                                <strong className="text-emerald-600 dark:text-emerald-400 font-bold">{formatPrice(s.price)} (Paid)</strong>
                              ) : isPromo100 ? (
                                <strong className="text-purple-600 dark:text-purple-400 font-bold">₹0 (100% OFF Pass)</strong>
                              ) : (
                                <strong className="text-sky-600 dark:text-sky-400 font-bold">Free (Trial)</strong>
                              )}
                            </span>
                            <span>·</span>
                            <span>
                              Started: {new Date(s.startedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                            </span>
                            {s.expiresAt && (
                              <>
                                <span>·</span>
                                <span>
                                  Expires: {new Date(s.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                </span>
                              </>
                            )}
                            {s.referralCodeUsed && (
                              <>
                                <span>·</span>
                                <span className="rounded-md bg-purple-500/15 border border-purple-500/30 px-1.5 py-0.5 text-[10px] font-mono text-purple-700 dark:text-purple-300 font-bold">
                                  Promo: {s.referralCodeUsed}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* QUICK ACTION CONTROLS */}
                        {matchedCreator && (
                          <div className="flex items-center gap-2 shrink-0">
                            <Button
                              type="button"
                              variant="ghost"
                              className="px-2.5 py-1.5 text-xs text-tealdeep bg-tealdeep/10 hover:bg-tealdeep/20 ring-1 ring-tealdeep/30 flex items-center gap-1 cursor-pointer"
                              onClick={() => handleActivatePass(matchedCreator, "1m", "1 Month")}
                              title="Add 1 Month subscription"
                            >
                              <Plus className="size-3" />
                              <span>+1M</span>
                            </Button>

                            <Button
                              type="button"
                              variant="ghost"
                              className="px-2.5 py-1.5 text-xs text-saffrondeep bg-saffrontint hover:bg-saffrontint ring-1 ring-primary/30 flex items-center gap-1 cursor-pointer"
                              onClick={() => handleActivatePass(matchedCreator, "3m", "3 Months")}
                              title="Add 3 Months subscription"
                            >
                              <Award className="size-3" />
                              <span>+3M</span>
                            </Button>
                          </div>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            );
          })()}
        </div>
      ) : null}

      {/* ── TAB: SPECIAL REFERRALS & PAYOUTS ────────────────────────────── */}
      {tab === "Special Referrals" ? (
        <div className="mt-5 space-y-6">
          {/* Header Stats & Quick Overview */}
          {(() => {
            const pendingReqs = withdrawalRequests.filter((r) => r.status === "pending");
            const paidReqs = withdrawalRequests.filter((r) => r.status === "paid");
            const rejectedReqs = withdrawalRequests.filter((r) => r.status === "rejected");
            const pendingApps = creators.filter((c) => c.specialReferralProgram?.status === "pending");
            const activeCreators = creators.filter((c) => c.specialReferralProgram?.status === "active");

            const pendingTotalAmt = pendingReqs.reduce((acc, r) => acc + (r.amount || 0), 0);
            const paidTotalAmt = paidReqs.reduce((acc, r) => acc + (r.amount || 0), 0);

            return (
              <div className="space-y-6">
                {/* Metrics Cards */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                  <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                        Pending Payouts
                      </span>
                      <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                        {pendingReqs.length} reqs
                      </span>
                    </div>
                    <p className="text-2xl font-display font-extrabold text-foreground mt-2">
                      ₹{pendingTotalAmt.toLocaleString("en-IN")}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">Awaiting bank/UPI transfer</p>
                  </div>

                  <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                        Total Paid Out
                      </span>
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        {paidReqs.length} paid
                      </span>
                    </div>
                    <p className="text-2xl font-display font-extrabold text-foreground mt-2">
                      ₹{paidTotalAmt.toLocaleString("en-IN")}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">Successfully settled</p>
                  </div>

                  <div className="rounded-2xl border border-primary/30 bg-saffrontint p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-saffrondeep">Pending Applications</span>
                      <span className="rounded-full bg-saffrontint px-2 py-0.5 text-[10px] font-bold text-saffrondeep">
                        Review
                      </span>
                    </div>
                    <p className="text-2xl font-display font-extrabold text-foreground mt-2">
                      {pendingApps.length}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">Creators applied for cash</p>
                  </div>

                  <div className="rounded-2xl border border-border/80 bg-background/60 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-muted-foreground">Active Enrolled</span>
                      <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-bold text-tealdeep">
                        Cash Mode
                      </span>
                    </div>
                    <p className="text-2xl font-display font-extrabold text-foreground mt-2">
                      {activeCreators.length}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">Earning cash per referral</p>
                  </div>
                </div>

                {specialFeedback && (
                  <div
                    className={`rounded-2xl border p-4 text-xs font-medium flex items-center justify-between ${
                      specialFeedback.type === "success"
                        ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
                        : "bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-300"
                    }`}
                  >
                    <span>{specialFeedback.msg}</span>
                    <button
                      type="button"
                      onClick={() => setSpecialFeedback(null)}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      <X className="size-4" />
                    </button>
                  </div>
                )}

                {/* Sub-Tabs Selector */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-b border-border/80 pb-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSpecialSubTab("withdrawals")}
                      className={`rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                        specialSubTab === "withdrawals"
                          ? "bg-foreground text-background shadow-xs"
                          : "bg-secondary/60 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      💸 Withdrawal Requests &amp; Payouts ({withdrawalRequests.length})
                      {pendingReqs.length > 0 && (
                        <span className="ml-1.5 rounded-full bg-amber-500 px-1.5 py-0.2 text-[10px] text-white font-bold">
                          {pendingReqs.length}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setSpecialSubTab("applications")}
                      className={`rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
                        specialSubTab === "applications"
                          ? "bg-foreground text-background shadow-xs"
                          : "bg-secondary/60 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      👥 Applications &amp; Enrolled Creators (
                      {creators.filter((c) => c.specialReferralProgram).length})
                      {pendingApps.length > 0 && (
                        <span className="ml-1.5 rounded-full bg-primary px-1.5 py-0.2 text-[10px] text-white font-bold">
                          {pendingApps.length}
                        </span>
                      )}
                    </button>
                  </div>

                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search by creator name, UPI, handle..."
                      value={specialSearch}
                      onChange={(e) => setSpecialSearch(e.target.value)}
                      className="rounded-full border border-input bg-background/80 px-4 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 w-full sm:w-64"
                    />
                    {specialSearch && (
                      <button
                        type="button"
                        onClick={() => setSpecialSearch("")}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        <X className="size-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* ── SUB-TAB 1: WITHDRAWAL REQUESTS & PAYOUTS ─────────────────── */}
                {specialSubTab === "withdrawals" && (
                  <div className="space-y-4">
                    {/* Status Filters */}
                    <div className="flex flex-wrap gap-2">
                      {(["all", "pending", "paid", "rejected"] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setWithdrawalFilter(st)}
                          className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition-all cursor-pointer ${
                            withdrawalFilter === st
                              ? "bg-primary text-primary-foreground font-semibold"
                              : "bg-secondary/50 text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {st === "all"
                            ? `All Requests (${withdrawalRequests.length})`
                            : st === "pending"
                            ? `Pending (${pendingReqs.length})`
                            : st === "paid"
                            ? `Paid (${paidReqs.length})`
                            : `Rejected (${rejectedReqs.length})`}
                        </button>
                      ))}
                    </div>

                    {/* Table */}
                    {(() => {
                      const q = specialSearch.trim().toLowerCase();
                      const filtered = withdrawalRequests.filter((r) => {
                        if (withdrawalFilter !== "all" && r.status !== withdrawalFilter) return false;
                        if (!q) return true;
                        return (
                          r.creatorName?.toLowerCase().includes(q) ||
                          r.creatorHandle?.toLowerCase().includes(q) ||
                          r.payoutDetails.upiId?.toLowerCase().includes(q) ||
                          r.payoutDetails.accountNumber?.includes(q) ||
                          r.payoutDetails.bankName?.toLowerCase().includes(q)
                        );
                      });

                      if (filtered.length === 0) {
                        return (
                          <div className="rounded-2xl border border-dashed border-border/80 p-8 text-center bg-background/50">
                            <p className="text-sm font-semibold text-muted-foreground">
                              No withdrawal requests found.
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              When creators request payouts, they will appear here with full banking and UPI details for disbursement.
                            </p>
                          </div>
                        );
                      }

                      return (
                        <div className="overflow-x-auto rounded-2xl border border-border/80 bg-background/60 shadow-sm">
                          <table className="w-full text-left text-xs">
                            <thead className="border-b border-border bg-secondary/80 font-semibold text-muted-foreground uppercase tracking-wider">
                              <tr>
                                <th className="px-4 py-3">Creator</th>
                                <th className="px-4 py-3">Amount</th>
                                <th className="px-4 py-3">Payout Details (UPI &amp; Bank)</th>
                                <th className="px-4 py-3">Requested At</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Ref / Reason</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                              {filtered.map((req) => {
                                const creator = creators.find((c) => c.id === req.creatorId);
                                const phone = creator?.contact?.whatsapp || creator?.contact?.phone || "";

                                return (
                                  <tr key={req.id} className="hover:bg-secondary/20 transition-colors">
                                    <td className="px-4 py-3">
                                      <div className="flex items-center gap-2.5">
                                        {creator?.photo ? (
                                          <img
                                            src={creator.photo}
                                            alt={req.creatorName}
                                            className="size-8 rounded-lg object-cover ring-1 ring-border shrink-0"
                                          />
                                        ) : (
                                          <div className="size-8 rounded-lg bg-saffrontint text-saffrondeep flex items-center justify-center font-bold text-xs shrink-0">
                                            {(req.creatorName || "C").slice(0, 2).toUpperCase()}
                                          </div>
                                        )}
                                        <div className="min-w-0">
                                          <p className="font-bold text-foreground truncate">
                                            {req.creatorName || creator?.displayName || "Unknown Creator"}
                                          </p>
                                          <p className="text-[11px] text-muted-foreground font-mono truncate">
                                            @{req.creatorHandle || creator?.instagram || req.creatorId}
                                          </p>
                                        </div>
                                      </div>
                                    </td>

                                    <td className="px-4 py-3 whitespace-nowrap">
                                      <span className="font-display font-extrabold text-sm text-foreground">
                                        ₹{req.amount.toLocaleString("en-IN")}
                                      </span>
                                    </td>

                                    <td className="px-4 py-3">
                                      <div className="space-y-1 font-mono text-[11px]">
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-muted-foreground">UPI:</span>
                                          <strong className="text-foreground">{req.payoutDetails.upiId}</strong>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              navigator.clipboard.writeText(req.payoutDetails.upiId);
                                              setSpecialFeedback({
                                                id: req.id,
                                                msg: `Copied UPI ID: ${req.payoutDetails.upiId}`,
                                                type: "success",
                                              });
                                            }}
                                            className="text-muted-foreground hover:text-foreground cursor-pointer"
                                            title="Copy UPI ID"
                                          >
                                            <Copy className="size-3" />
                                          </button>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-muted-foreground">A/C:</span>
                                          <span className="text-foreground">
                                            {req.payoutDetails.accountNumber} ({req.payoutDetails.bankName})
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              navigator.clipboard.writeText(req.payoutDetails.accountNumber);
                                              setSpecialFeedback({
                                                id: req.id,
                                                msg: `Copied Bank A/C: ${req.payoutDetails.accountNumber}`,
                                                type: "success",
                                              });
                                            }}
                                            className="text-muted-foreground hover:text-foreground cursor-pointer"
                                            title="Copy A/C Number"
                                          >
                                            <Copy className="size-3" />
                                          </button>
                                        </div>
                                        <div className="text-[10px] text-muted-foreground">
                                          Holder: {req.payoutDetails.accountHolderName} • IFSC:{" "}
                                          <strong className="text-foreground">{req.payoutDetails.ifscCode}</strong>
                                        </div>
                                      </div>
                                    </td>

                                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                                      {new Date(req.requestedAt).toLocaleDateString("en-IN", {
                                        month: "short",
                                        day: "numeric",
                                        year: "numeric",
                                        hour: "2-digit",
                                        minute: "2-digit",
                                      })}
                                    </td>

                                    <td className="px-4 py-3 whitespace-nowrap">
                                      {req.status === "paid" ? (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                          <Check className="size-3" />
                                          Paid
                                        </span>
                                      ) : req.status === "rejected" ? (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-600 dark:text-rose-400 border border-rose-500/30">
                                          <X className="size-3" />
                                          Rejected (Refunded)
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400 border border-amber-500/30">
                                          <Clock className="size-3" />
                                          Pending
                                        </span>
                                      )}
                                    </td>

                                    <td className="px-4 py-3">
                                      {req.status === "paid" ? (
                                        <div className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                                          {req.transactionReference ? `UTR: ${req.transactionReference}` : "Paid"}
                                        </div>
                                      ) : req.status === "rejected" ? (
                                        <div className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                                          {req.adminNotes || "Details mismatched"}
                                        </div>
                                      ) : (
                                        <span className="text-xs text-muted-foreground">—</span>
                                      )}
                                    </td>

                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                      {req.status === "pending" ? (
                                        <div className="flex items-center justify-end gap-2">
                                          <Button
                                            onClick={() => {
                                              setPayingWithdrawal(req);
                                              setPayoutUtrInput("");
                                            }}
                                            className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] px-3 py-1 shadow-xs"
                                          >
                                            <Check className="size-3" />
                                            <span>Mark Paid</span>
                                          </Button>
                                          <Button
                                            variant="outline"
                                            onClick={() => {
                                              setRejectingWithdrawal(req);
                                              setRejectWithdrawalReason("");
                                            }}
                                            className="rounded-xl text-rose-600 hover:bg-rose-500/10 border-rose-500/30 font-semibold text-[11px] px-2.5 py-1"
                                          >
                                            <X className="size-3" />
                                            <span>Reject</span>
                                          </Button>
                                        </div>
                                      ) : (
                                        <span className="text-xs text-muted-foreground">Processed</span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* ── SUB-TAB 2: APPLICATIONS & ENROLLED CREATORS ────────────────── */}
                {specialSubTab === "applications" && (
                  <div className="space-y-4">
                    {/* Status Filters */}
                    <div className="flex flex-wrap gap-2">
                      {(["all", "pending", "active", "rejected", "closed"] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setAppFilter(st)}
                          className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition-all cursor-pointer ${
                            appFilter === st
                              ? "bg-primary text-primary-foreground font-semibold"
                              : "bg-secondary/50 text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          {st === "all"
                            ? `All Creators (${creators.filter((c) => c.specialReferralProgram).length})`
                            : st === "pending"
                            ? `Pending Applications (${creators.filter((c) => c.specialReferralProgram?.status === "pending").length})`
                            : st === "active"
                            ? `Active Enrolled (${creators.filter((c) => c.specialReferralProgram?.status === "active").length})`
                            : st === "rejected"
                            ? `Rejected (${creators.filter((c) => c.specialReferralProgram?.status === "rejected").length})`
                            : `Closed (${creators.filter((c) => c.specialReferralProgram?.status === "closed").length})`}
                        </button>
                      ))}
                    </div>

                    {/* Table */}
                    {(() => {
                      const q = specialSearch.trim().toLowerCase();
                      const enrolledCreators = creators.filter((c) => {
                        if (!c.specialReferralProgram) return false;
                        if (appFilter !== "all" && c.specialReferralProgram.status !== appFilter) return false;
                        if (!q) return true;
                        return (
                          (c.name || c.displayName || "").toLowerCase().includes(q) ||
                          (c.instagram || "").toLowerCase().includes(q) ||
                          c.specialReferralProgram.payoutDetails?.upiId?.toLowerCase().includes(q) ||
                          c.specialReferralProgram.payoutDetails?.bankName?.toLowerCase().includes(q)
                        );
                      });

                      if (enrolledCreators.length === 0) {
                        return (
                          <div className="rounded-2xl border border-dashed border-border/80 p-8 text-center bg-background/50">
                            <p className="text-sm font-semibold text-muted-foreground">
                              No creators found for this status.
                            </p>
                          </div>
                        );
                      }

                      return (
                        <div className="overflow-x-auto rounded-2xl border border-border/80 bg-background/60 shadow-sm">
                          <table className="w-full text-left text-xs">
                            <thead className="border-b border-border bg-secondary/80 font-semibold text-muted-foreground uppercase tracking-wider">
                              <tr>
                                <th className="px-4 py-3">Creator</th>
                                <th className="px-4 py-3">Applied At</th>
                                <th className="px-4 py-3">Payout Details (UPI &amp; Bank)</th>
                                <th className="px-4 py-3">Status</th>
                                <th className="px-4 py-3">Wallet Balance</th>
                                <th className="px-4 py-3">Total Earned</th>
                                <th className="px-4 py-3 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                              {enrolledCreators.map((c) => {
                                const prog = c.specialReferralProgram!;
                                const p = prog.payoutDetails;

                                return (
                                  <tr key={c.id} className="hover:bg-secondary/20 transition-colors">
                                    <td className="px-4 py-3">
                                      <div className="flex items-center gap-2.5">
                                        {c.photo ? (
                                          <img
                                            src={c.photo}
                                            alt={c.name}
                                            className="size-8 rounded-lg object-cover ring-1 ring-border shrink-0"
                                          />
                                        ) : (
                                          <div className="size-8 rounded-lg bg-saffrontint text-saffrondeep flex items-center justify-center font-bold text-xs shrink-0">
                                            {(c.name || c.displayName || "C").slice(0, 2).toUpperCase()}
                                          </div>
                                        )}
                                        <div className="min-w-0">
                                          <p className="font-bold text-foreground truncate">
                                            {c.name || c.displayName}
                                          </p>
                                          <p className="text-[11px] text-muted-foreground font-mono truncate">
                                            @{c.instagram || c.id}
                                          </p>
                                        </div>
                                      </div>
                                    </td>

                                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                                      {prog.appliedAt
                                        ? new Date(prog.appliedAt).toLocaleDateString("en-IN", {
                                            month: "short",
                                            day: "numeric",
                                            year: "numeric",
                                          })
                                        : "N/A"}
                                    </td>

                                    <td className="px-4 py-3">
                                      <div className="space-y-0.5 font-mono text-[11px]">
                                        <div>
                                          <span className="text-muted-foreground">UPI:</span>{" "}
                                          <strong className="text-foreground">{p?.upiId || "N/A"}</strong>
                                        </div>
                                        <div>
                                          <span className="text-muted-foreground">Bank:</span>{" "}
                                          <span className="text-foreground">
                                            {p?.bankName}{p?.branchName ? ` (${p.branchName})` : ""} ({p?.accountNumber})
                                          </span>
                                        </div>
                                        <div className="text-[10px] text-muted-foreground">
                                          Holder: {p?.accountHolderName} • IFSC: {p?.ifscCode}
                                        </div>
                                      </div>
                                    </td>

                                    <td className="px-4 py-3 whitespace-nowrap">
                                      {prog.status === "active" ? (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                                          <Check className="size-3" />
                                          Active (Earning Cash)
                                        </span>
                                      ) : prog.status === "pending" ? (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-400 border border-amber-500/30">
                                          <Clock className="size-3" />
                                          Pending Review
                                        </span>
                                      ) : prog.status === "rejected" ? (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-600 dark:text-rose-400 border border-rose-500/30">
                                          <X className="size-3" />
                                          Rejected
                                        </span>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground border border-border">
                                          Closed
                                        </span>
                                      )}
                                    </td>

                                    <td className="px-4 py-3 whitespace-nowrap font-bold text-foreground">
                                      ₹{(prog.walletBalance || 0).toLocaleString("en-IN")}
                                    </td>

                                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                                      ₹{(prog.totalEarned || 0).toLocaleString("en-IN")}
                                    </td>

                                    <td className="px-4 py-3 text-right whitespace-nowrap">
                                      <div className="flex items-center justify-end gap-2">
                                        {prog.status === "pending" ? (
                                          <>
                                            <Button
                                              onClick={async () => {
                                                setSpecialActionLoading(true);
                                                const res = await updateSpecialReferralStatus(c.id, "active");
                                                setSpecialActionLoading(false);
                                                if (res.success) {
                                                  setSpecialFeedback({
                                                    id: c.id,
                                                    msg: `Approved special referral program for ${c.name || c.displayName}!`,
                                                    type: "success",
                                                  });
                                                }
                                              }}
                                              disabled={specialActionLoading}
                                              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] px-3 py-1 shadow-xs"
                                            >
                                              <Check className="size-3" />
                                              <span>Approve</span>
                                            </Button>

                                            <Button
                                              variant="outline"
                                              onClick={() => {
                                                setRejectingAppCreatorId(c.id);
                                                setRejectAppReason("");
                                              }}
                                              className="rounded-xl text-rose-600 hover:bg-rose-500/10 border-rose-500/30 font-semibold text-[11px] px-2.5 py-1"
                                            >
                                              <X className="size-3" />
                                              <span>Reject</span>
                                            </Button>
                                          </>
                                        ) : prog.status === "active" ? (
                                          <Button
                                            variant="outline"
                                            onClick={async () => {
                                              if (
                                                confirm(
                                                  `Are you sure you want to close the Special Referral Program for ${c.name || c.displayName}? They will immediately revert to receiving +7 bonus subscription days for referrals.`,
                                                )
                                              ) {
                                                setSpecialActionLoading(true);
                                                const res = await updateSpecialReferralStatus(c.id, "closed");
                                                setSpecialActionLoading(false);
                                                if (res.success) {
                                                  setSpecialFeedback({
                                                    id: c.id,
                                                    msg: `Closed special program for ${c.name || c.displayName}. Creator will receive +7 bonus days henceforth.`,
                                                    type: "success",
                                                  });
                                                }
                                              }
                                            }}
                                            disabled={specialActionLoading}
                                            className="rounded-xl text-amber-600 hover:bg-amber-500/10 border-amber-500/30 font-semibold text-[11px] px-2.5 py-1"
                                          >
                                            <span>Close Program</span>
                                          </Button>
                                        ) : (
                                          <Button
                                            variant="outline"
                                            onClick={async () => {
                                              setSpecialActionLoading(true);
                                              const res = await updateSpecialReferralStatus(c.id, "active");
                                              setSpecialActionLoading(false);
                                              if (res.success) {
                                                setSpecialFeedback({
                                                  id: c.id,
                                                  msg: `Re-activated special referral program for ${c.name || c.displayName}!`,
                                                  type: "success",
                                                });
                                              }
                                            }}
                                            disabled={specialActionLoading}
                                            className="rounded-xl text-saffrondeep hover:bg-saffrontint border-primary/30 font-semibold text-[11px] px-2.5 py-1"
                                          >
                                            <span>Reactivate</span>
                                          </Button>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      ) : null}

      {/* ── TAB 4: BUSINESSES ───────────────────────────────────────────── */}
      {tab === "Businesses" ? (
        <div className="mt-5 space-y-5">
          {/* Header Stats & Refresh Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-secondary/30 p-4 rounded-2xl border border-border/80">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-xl bg-saffrontint text-saffrondeep flex items-center justify-center font-bold shrink-0">
                <Building2 className="size-5" />
              </div>
              <div>
                <h3 className="font-semibold text-base leading-tight">
                  Registered Business Accounts
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Brands, agencies, and marketers registered on Influencer Dhundo ({businessAccounts.length} total)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                className="px-3 py-2 text-xs flex items-center gap-1.5 bg-background hover:bg-secondary cursor-pointer ring-1 ring-border shadow-xs font-semibold"
                onClick={() => exportBusinessesToCsv(filteredBusinesses)}
                disabled={filteredBusinesses.length === 0}
                title="Export registered businesses to CSV"
              >
                <Download className="size-3.5" />
                <span>Export CSV ({filteredBusinesses.length})</span>
              </Button>

              <Button
                variant="ghost"
                className="px-3 py-2 text-xs flex items-center gap-1.5 ring-1 ring-border bg-background hover:bg-secondary cursor-pointer"
                onClick={loadBusinesses}
                disabled={loadingBusinesses}
              >
                <RefreshCw className={`size-3.5 ${loadingBusinesses ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </Button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="size-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <TextInput
              value={businessSearch}
              onChange={(e) => setBusinessSearch(e.target.value)}
              placeholder="Search by company name, contact person, mobile, or email..."
              className="pl-10 pr-10 py-2 text-sm bg-background"
            />
            {businessSearch ? (
              <button
                type="button"
                onClick={() => setBusinessSearch("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer text-xs"
              >
                <X className="size-4" />
              </button>
            ) : null}
          </div>

          {/* Businesses List */}
          {loadingBusinesses && businessAccounts.length === 0 ? (
            <Card className="py-12 flex flex-col items-center justify-center text-center">
              <Loader2 className="size-6 animate-spin text-saffrondeep mb-2" />
              <p className="text-sm text-muted-foreground">Loading registered businesses...</p>
            </Card>
          ) : filteredBusinesses.length === 0 ? (
            <Card className="py-12 flex flex-col items-center justify-center text-center">
              <Building2 className="size-10 text-muted-foreground/40 mb-3" />
              <h4 className="font-semibold text-base text-foreground">
                {businessSearch ? "No matching businesses found" : "No business accounts registered yet"}
              </h4>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                {businessSearch
                  ? `No businesses match "${businessSearch}". Try clearing your search query.`
                  : "When brands and agencies sign up on Influencer Dhundo, their accounts and contact information will appear here."}
              </p>
              {businessSearch && (
                <Button
                  variant="ghost"
                  className="mt-4 px-3 py-1.5 text-xs ring-1 ring-border cursor-pointer"
                  onClick={() => setBusinessSearch("")}
                >
                  Clear search
                </Button>
              )}
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredBusinesses.map((b) => {
                const cleanPhone = b.mobile ? b.mobile.replace(/\D/g, "") : "";
                const isPhoneCopied = copiedContact === `phone-${b.mobile}`;
                const isEmailCopied = copiedContact === `email-${b.email}`;

                return (
                  <Card
                    key={b.id || `${b.mobile}-${b.email}`}
                    className="p-4 sm:p-5 transition-all hover:border-foreground/30 hover:shadow-sm"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      {/* Business & Contact Name */}
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <div className="size-11 rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-transparent border border-primary/20 text-saffrondeep flex items-center justify-center font-bold text-base shrink-0 select-none uppercase">
                          {b.businessName?.charAt(0) || b.name?.charAt(0) || "B"}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-bold text-base text-foreground truncate">
                              {b.businessName || "Unnamed Business"}
                            </h4>
                            {b.authUserId ? (
                              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 text-[10px] font-semibold ring-1 ring-emerald-500/20">
                                <CheckCircle2 className="size-3 shrink-0" />
                                Registered User
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-md bg-secondary text-muted-foreground px-2 py-0.5 text-[10px] font-medium ring-1 ring-border">
                                Business Account
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
                            <User className="size-3 text-muted-foreground shrink-0" />
                            <span className="font-medium text-foreground">{b.name}</span>
                            <span>· Contact Person</span>
                          </p>

                          {/* Contact Details Badges */}
                          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                            {/* Mobile / Phone */}
                            {b.mobile ? (
                              <div className="inline-flex items-center gap-1.5 rounded-lg bg-secondary/60 px-2.5 py-1 text-foreground font-mono text-xs ring-1 ring-border">
                                <Phone className="size-3 text-saffrondeep shrink-0" />
                                <span>{b.mobile}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyBusinessInfo(b.mobile, "phone")}
                                  className="ml-1 text-muted-foreground hover:text-foreground cursor-pointer"
                                  title="Copy phone number"
                                >
                                  {isPhoneCopied ? (
                                    <Check className="size-3 text-emerald-500" />
                                  ) : (
                                    <Copy className="size-3" />
                                  )}
                                </button>
                              </div>
                            ) : null}

                            {/* Email */}
                            {b.email ? (
                              <div className="inline-flex items-center gap-1.5 rounded-lg bg-secondary/60 px-2.5 py-1 text-foreground font-mono text-xs ring-1 ring-border max-w-full truncate">
                                <Mail className="size-3 text-sky-500 shrink-0" />
                                <span className="truncate">{b.email}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyBusinessInfo(b.email, "email")}
                                  className="ml-1 text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                                  title="Copy email"
                                >
                                  {isEmailCopied ? (
                                    <Check className="size-3 text-emerald-500" />
                                  ) : (
                                    <Copy className="size-3" />
                                  )}
                                </button>
                              </div>
                            ) : null}

                            {/* Created Date */}
                            {b.createdAt ? (
                              <div className="inline-flex items-center gap-1 rounded-lg bg-background px-2.5 py-1 text-[11px] text-muted-foreground ring-1 ring-border">
                                <Calendar className="size-3 shrink-0" />
                                <span>
                                  Joined{" "}
                                  {new Date(b.createdAt).toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })}
                                </span>
                              </div>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      {/* Quick Contact Actions */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-border/60">
                        {b.mobile && cleanPhone ? (
                          <>
                            <a
                              href={`https://wa.me/91${cleanPhone.slice(-10)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 px-3 py-2 text-xs font-semibold ring-1 ring-emerald-500/30 transition-colors"
                              title="Chat on WhatsApp"
                            >
                              <MessageSquare className="size-3.5" />
                              <span>WhatsApp</span>
                            </a>

                            <a
                              href={`tel:${b.mobile}`}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-secondary text-foreground hover:bg-secondary/80 px-3 py-2 text-xs font-semibold ring-1 ring-border transition-colors"
                              title="Call phone"
                            >
                              <PhoneCall className="size-3.5 text-saffrondeep" />
                              <span>Call</span>
                            </a>
                          </>
                        ) : null}

                        {b.email ? (
                          <a
                            href={`mailto:${b.email}?subject=Hello%20from%20Influencer%20Dhundo`}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-secondary text-foreground hover:bg-secondary/80 px-3 py-2 text-xs font-semibold ring-1 ring-border transition-colors"
                            title="Send Email"
                          >
                            <Mail className="size-3.5 text-sky-500" />
                            <span>Email</span>
                          </a>
                        ) : null}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {/* ── TAB 5: REPORTS ──────────────────────────────────────────────── */}
      {tab === "Reports" ? (
        <Card className="mt-5">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
            <div>
              <h2 className="text-lg font-bold">Reported Profiles</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Profiles flagged by visitors and businesses for policy violations or inaccuracies.
              </p>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-secondary text-foreground font-semibold">
              {reports.length} {reports.length === 1 ? "report" : "reports"}
            </span>
          </div>

          {reports.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">No reported profiles.</p>
          ) : (
            <ul className="space-y-4 text-sm divide-y divide-border">
              {reports.map((r) => {
                const targetCreator = creators.find((c) => c.id === r.creatorId);
                const creatorName = targetCreator?.displayName || targetCreator?.name || r.creatorId;
                const isSuspended = targetCreator?.status === "Suspended";

                return (
                  <li key={r.id} className="pt-4 first:pt-0">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex-1 min-w-[240px]">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link
                            to="/creators/$creatorId"
                            params={{ creatorId: r.creatorId }}
                            target="_blank"
                            className="font-bold text-foreground hover:underline inline-flex items-center gap-1"
                          >
                            <span>{creatorName}</span>
                            <ExternalLink className="size-3 text-muted-foreground" />
                          </Link>
                          <span className="inline-block rounded-md bg-destructive/10 text-destructive border border-destructive/20 px-2 py-0.5 text-xs font-semibold">
                            {r.reason}
                          </span>
                          {isSuspended && (
                            <span className="inline-block rounded-md bg-rose/10 text-rose px-2 py-0.5 text-xs font-semibold">
                              Suspended
                            </span>
                          )}
                        </div>
                        {r.details ? (
                          <p className="mt-2 text-sm text-muted-foreground bg-secondary/30 p-2.5 rounded-lg border border-border/50">
                            {r.details}
                          </p>
                        ) : null}
                        <p className="mt-1.5 text-xs text-muted-foreground">
                          Reported on: {new Date(r.at).toLocaleString("en-IN")}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {!isSuspended && (
                          <Button
                            variant="outline"
                            className="px-3 py-1.5 text-xs h-auto border-destructive/40 text-destructive hover:bg-destructive/10"
                            onClick={() => setCreatorStatus(r.creatorId, "Suspended")}
                          >
                            Suspend creator
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          className="px-3 py-1.5 text-xs h-auto text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                          onClick={() => removeReport(r.id)}
                        >
                          Dismiss report
                        </Button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      ) : null}

      {/* ── TAB 6: TAXONOMY ─────────────────────────────────────────────── */}
      {tab === "Taxonomy" ? (
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <Card>
            <h2 className="text-lg">Categories</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <span
                  key={c}
                  className="rounded-full bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground ring-1 ring-border"
                >
                  {c}
                </span>
              ))}
            </div>
          </Card>
          <Card>
            <h2 className="text-lg">Locations</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {CITIES.map((c) => (
                <span
                  key={c}
                  className="rounded-full bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground ring-1 ring-border"
                >
                  {c}
                </span>
              ))}
            </div>
          </Card>
        </div>
      ) : null}
      {/* ── EDIT CREATOR MODAL ── */}
      {editingCreator && (
        <EditCreatorModal
          creator={editingCreator}
          onClose={() => setEditingCreator(null)}
          onSave={async (updated) => {
            return await updateCreator(updated);
          }}
        />
      )}

      {/* ── MARK AS PAID MODAL ── */}
      {payingWithdrawal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                  <CheckCircle2 className="size-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-foreground">Mark Payout as Paid</h3>
                  <p className="text-xs text-muted-foreground">
                    Record settlement and notify creator
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setPayingWithdrawal(null);
                  setPayoutUtrInput("");
                }}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Payout Summary Box */}
            <div className="rounded-xl border border-border bg-background p-4 space-y-3">
              <div className="flex items-baseline justify-between border-b border-border/60 pb-3">
                <span className="text-xs text-muted-foreground">Amount to Disburse</span>
                <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                  ₹{payingWithdrawal.amount.toLocaleString("en-IN")}
                </span>
              </div>

              {/* Creator details */}
              {(() => {
                const c = creators.find((x) => x.id === payingWithdrawal.creatorId);
                const p = payingWithdrawal.payoutDetails;
                return (
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Creator:</span>
                      <span className="font-semibold text-foreground">
                        {c?.name || c?.displayName || payingWithdrawal.creatorId}
                      </span>
                    </div>
                    {p.upiId && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">UPI ID:</span>
                        <span className="font-mono font-medium text-foreground">{p.upiId}</span>
                      </div>
                    )}
                    {(p.accountNumber || p.bankAccountNumber) && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Bank Account:</span>
                        <span className="font-mono text-foreground">
                          {p.accountNumber || p.bankAccountNumber} ({p.ifscCode})
                        </span>
                      </div>
                    )}
                    {p.accountHolderName && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">A/C Holder:</span>
                        <span className="text-foreground">{p.accountHolderName}</span>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Transaction / UTR Input */}
            <div>
              <Field
                label="Bank UTR / Transaction Reference ID (Recommended)"
                hint="Input the bank/UPI reference number so creator can cross-verify in their bank statement."
              >
                <TextInput
                  value={payoutUtrInput}
                  onChange={(e) => setPayoutUtrInput(e.target.value)}
                  placeholder="e.g. 412389123891 or UPI/IMPS Ref"
                  className="font-mono text-xs"
                />
              </Field>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
              <Button
                variant="outline"
                onClick={() => {
                  setPayingWithdrawal(null);
                  setPayoutUtrInput("");
                }}
                disabled={specialActionLoading}
              >
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  setSpecialActionLoading(true);
                  const res = await updateWithdrawalRequest(payingWithdrawal.id, {
                    status: "paid",
                    transactionReference: payoutUtrInput.trim() || undefined,
                    processedAt: new Date().toISOString(),
                  });
                  setSpecialActionLoading(false);
                  if (res.success) {
                    setSpecialFeedback({
                      id: payingWithdrawal.id,
                      msg: `Marked withdrawal of ₹${payingWithdrawal.amount.toLocaleString("en-IN")} as paid successfully!`,
                      type: "success",
                    });
                    setPayingWithdrawal(null);
                    setPayoutUtrInput("");
                  } else {
                    alert(res.error || "Failed to update withdrawal status");
                  }
                }}
                disabled={specialActionLoading}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
              >
                {specialActionLoading ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Check className="mr-1.5 size-4" />
                    Confirm Payout Paid
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── REJECT WITHDRAWAL MODAL ── */}
      {rejectingWithdrawal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-2xl border border-rose-500/30 bg-card p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">
                  <AlertCircle className="size-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-foreground">Reject Withdrawal Request</h3>
                  <p className="text-xs text-muted-foreground">
                    Refunds balance to creator's wallet
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setRejectingWithdrawal(null);
                  setRejectWithdrawalReason("");
                }}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Refund Alert Banner */}
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-700 dark:text-amber-300 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <Sparkles className="size-3.5" />
                Automatic Balance Refund
              </div>
              <p>
                Rejecting this request will immediately refund{" "}
                <span className="font-bold">₹{rejectingWithdrawal.amount.toLocaleString("en-IN")}</span> back into the
                creator's wallet balance so they can update details and request again.
              </p>
            </div>

            {/* Mandatory Reason */}
            <div>
              <Field
                label="Rejection Reason (Required)"
                hint="This reason will be visible to the creator in their dashboard."
              >
                <TextArea
                  value={rejectWithdrawalReason}
                  onChange={(e) => setRejectWithdrawalReason(e.target.value)}
                  placeholder="e.g. Invalid IFSC code or UPI ID not receiving payments. Please verify in your settings and re-apply."
                  rows={3}
                  className="text-xs"
                />
              </Field>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
              <Button
                variant="outline"
                onClick={() => {
                  setRejectingWithdrawal(null);
                  setRejectWithdrawalReason("");
                }}
                disabled={specialActionLoading}
              >
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  if (!rejectWithdrawalReason.trim()) return;
                  setSpecialActionLoading(true);
                  const res = await updateWithdrawalRequest(rejectingWithdrawal.id, {
                    status: "rejected",
                    adminNotes: rejectWithdrawalReason.trim(),
                    processedAt: new Date().toISOString(),
                  });
                  setSpecialActionLoading(false);
                  if (res.success) {
                    setSpecialFeedback({
                      id: rejectingWithdrawal.id,
                      msg: `Rejected withdrawal request. ₹${rejectingWithdrawal.amount.toLocaleString("en-IN")} refunded to creator's wallet.`,
                      type: "success",
                    });
                    setRejectingWithdrawal(null);
                    setRejectWithdrawalReason("");
                  } else {
                    alert(res.error || "Failed to reject withdrawal request");
                  }
                }}
                disabled={!rejectWithdrawalReason.trim() || specialActionLoading}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold"
              >
                {specialActionLoading ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Rejecting & Refunding...
                  </>
                ) : (
                  <>
                    <X className="mr-1.5 size-4" />
                    Reject & Refund to Wallet
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── REJECT APPLICATION MODAL ── */}
      {rejectingAppCreatorId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="w-full max-w-lg rounded-2xl border border-rose-500/30 bg-card p-6 shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">
                  <AlertCircle className="size-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-foreground">Reject Special Referral Application</h3>
                  <p className="text-xs text-muted-foreground">
                    Creator will continue receiving standard +7 bonus days
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setRejectingAppCreatorId(null);
                  setRejectAppReason("");
                }}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                <X className="size-4" />
              </button>
            </div>

            {(() => {
              const c = creators.find((x) => x.id === rejectingAppCreatorId);
              return (
                <div className="rounded-xl border border-border bg-background p-3 text-xs flex justify-between items-center">
                  <span className="text-muted-foreground">Applying Creator:</span>
                  <span className="font-bold text-foreground">
                    {c?.name || c?.displayName || rejectingAppCreatorId}
                  </span>
                </div>
              );
            })()}

            {/* Mandatory Reason */}
            <div>
              <Field
                label="Rejection Reason (Required)"
                hint="Let the creator know why their application was not accepted at this time."
              >
                <TextArea
                  value={rejectAppReason}
                  onChange={(e) => setRejectAppReason(e.target.value)}
                  placeholder="e.g. Account does not meet minimum follower / profile verification requirements yet. Feel free to re-apply once your profile is completed."
                  rows={3}
                  className="text-xs"
                />
              </Field>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
              <Button
                variant="outline"
                onClick={() => {
                  setRejectingAppCreatorId(null);
                  setRejectAppReason("");
                }}
                disabled={specialActionLoading}
              >
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  if (!rejectingAppCreatorId || !rejectAppReason.trim()) return;
                  setSpecialActionLoading(true);
                  const res = await updateSpecialReferralStatus(
                    rejectingAppCreatorId,
                    "rejected",
                    rejectAppReason.trim(),
                  );
                  setSpecialActionLoading(false);
                  if (res.success) {
                    setSpecialFeedback({
                      id: rejectingAppCreatorId,
                      msg: `Application rejected with feedback.`,
                      type: "success",
                    });
                    setRejectingAppCreatorId(null);
                    setRejectAppReason("");
                  } else {
                    alert(res.error || "Failed to reject application");
                  }
                }}
                disabled={!rejectAppReason.trim() || specialActionLoading}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold"
              >
                {specialActionLoading ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Rejecting...
                  </>
                ) : (
                  <>
                    <X className="mr-1.5 size-4" />
                    Reject Application
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
          </main>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Edit Creator Modal Component
// ─────────────────────────────────────────────────────────────────────────────
function EditCreatorModal({
  creator,
  onClose,
  onSave,
}: {
  creator: Creator;
  onClose: () => void;
  onSave: (updated: Creator) => Promise<boolean>;
}) {
  const [form, setForm] = useState<Creator>({
    ...creator,
    otherSocials: creator.otherSocials || [],
    categories: creator.categories || [],
    contentTypes: creator.contentTypes || [],
    languages: creator.languages || [],
    contact: creator.contact || { phone: "", whatsapp: "", email: "" },
  });

  const [activeTab, setActiveTab] = useState<
    "identity" | "location" | "social" | "pricing" | "categories" | "contact"
  >("identity");

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Close modal on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Handle Photo Upload directly to Supabase Storage
  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setUploadError("Please select a valid image file (PNG, JPG, WebP).");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("Image exceeds 5MB size limit.");
      return;
    }

    try {
      setUploadingPhoto(true);
      setUploadError("");
      const publicUrl = await supabaseDb.uploadCreatorPhoto(
        file,
        `admin-edit-${creator.id}`,
      );
      if (publicUrl) {
        setForm((prev) => ({ ...prev, photo: publicUrl }));
      } else {
        setUploadError("Could not upload to storage bucket. You can paste a direct URL below.");
      }
    } catch (err: any) {
      setUploadError(err.message || "Failed to upload photo.");
    } finally {
      setUploadingPhoto(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemovePhoto = () => {
    setForm((prev) => ({ ...prev, photo: "" }));
    setUploadError("");
  };

  const toggleArrayItem = (
    key: "categories" | "contentTypes" | "languages",
    item: string,
  ) => {
    setForm((prev) => {
      const current = prev[key] || [];
      const next = current.includes(item)
        ? current.filter((x) => x !== item)
        : [...current, item];
      return { ...prev, [key]: next };
    });
  };

  const handleAddSocial = () => {
    setForm((prev) => ({
      ...prev,
      otherSocials: [
        ...(prev.otherSocials || []),
        { platform: "YouTube", handle: "" },
      ],
    }));
  };

  const handleUpdateSocial = (
    index: number,
    field: "platform" | "handle",
    value: string,
  ) => {
    setForm((prev) => {
      const list = [...(prev.otherSocials || [])];
      const currentItem = list[index] || { platform: "YouTube", handle: "" };
      list[index] = {
        platform: field === "platform" ? value : (currentItem.platform || "YouTube"),
        handle: field === "handle" ? value : (currentItem.handle || ""),
      };
      return { ...prev, otherSocials: list };
    });
  };

  const handleRemoveSocial = (index: number) => {
    setForm((prev) => ({
      ...prev,
      otherSocials: (prev.otherSocials || []).filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setSaveError("Creator Full Name is required.");
      return;
    }
    if (form.followers < 500) {
      setSaveError("Follower count must be at least 500.");
      return;
    }
    if (form.followers > 300000) {
      setSaveError("Follower count cannot exceed 300,000 (300K).");
      return;
    }
    if (form.startingPrice < 0) {
      setSaveError("Starting rate cannot be negative.");
      return;
    }
    if (form.startingPrice > 100000) {
      setSaveError("Starting rate cannot exceed ₹1,00,000.");
      return;
    }
    try {
      setSaving(true);
      setSaveError("");
      const ok = await onSave(form);
      if (ok) {
        setSaveSuccess(true);
        setTimeout(() => {
          onClose();
        }, 500);
      } else {
        setSaveError("Failed to update creator. Please try again.");
      }
    } catch (err: any) {
      setSaveError(err.message || "An unexpected error occurred while saving.");
    } finally {
      setSaving(false);
    }
  };

  const TABS_CONFIG = [
    { id: "identity", label: "Identity & Photo", icon: User },
    { id: "location", label: "Location & Bio", icon: Globe },
    { id: "social", label: "Socials & Reach", icon: Eye },
    { id: "pricing", label: "Pricing & Collabs", icon: IndianRupee },
    { id: "categories", label: "Categories & Formats", icon: Tag },
    { id: "contact", label: "Contact Info", icon: Phone },
  ] as const;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 sm:p-6 overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-3xl bg-background border border-border/90 shadow-2xl overflow-hidden my-auto flex flex-col max-h-[92vh]">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border/80 px-6 py-4 bg-secondary/30 shrink-0">
          <div className="flex items-center gap-3">
            {form.photo ? (
              <img
                src={form.photo}
                alt={form.name}
                className="size-10 rounded-xl object-cover ring-1 ring-border shadow-xs"
              />
            ) : (
              <div className="size-10 rounded-xl bg-secondary ring-1 ring-border flex items-center justify-center text-muted-foreground/60">
                <User className="size-5" />
              </div>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-foreground">
                  Edit Creator: {form.name || "Unnamed"}
                </h2>
                <span className="rounded-full bg-saffrontint px-2 py-0.5 text-[10px] font-mono font-semibold text-saffrondeep">
                  ID: {form.id}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Update profile photo, demographics, pricing, categories, and direct contact details.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="size-8 rounded-full flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Modal Tab Strip */}
        <div className="flex items-center gap-1.5 px-6 py-2.5 border-b border-border/60 bg-secondary/15 overflow-x-auto shrink-0 no-scrollbar">
          {TABS_CONFIG.map((t) => {
            const Icon = t.icon;
            const isSel = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  isSel
                    ? "bg-foreground text-background shadow-xs"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/60"
                }`}
              >
                <Icon className="size-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-y-auto">
          <div className="p-6 space-y-6 flex-1">
            
            {saveError && (
              <div className="rounded-2xl border border-rose/30 bg-rose/10 p-3.5 text-xs text-rose flex items-center gap-2">
                <AlertCircle className="size-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}

            {saveSuccess && (
              <div className="rounded-2xl border border-tealdeep/30 bg-tealdeep/10 p-3.5 text-xs text-tealdeep flex items-center gap-2">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>Creator details updated successfully! Closing...</span>
              </div>
            )}

            {/* ── TAB: IDENTITY & PHOTO ── */}
            {activeTab === "identity" && (
              <div className="space-y-6">
                {/* PHOTO MANAGEMENT CARD */}
                <div className="rounded-2xl border border-border/80 bg-secondary/20 p-4 sm:p-5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                    <Camera className="size-3.5 text-saffrondeep" /> Profile Picture
                  </h3>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                    <div className="relative shrink-0">
                      {form.photo ? (
                        <img
                          src={form.photo}
                          alt={form.name}
                          className="size-20 rounded-2xl object-cover ring-2 ring-border shadow-md bg-secondary"
                        />
                      ) : (
                        <div className="size-20 rounded-2xl bg-secondary ring-2 ring-border shadow-md flex items-center justify-center text-muted-foreground/50">
                          <User className="size-8" />
                        </div>
                      )}
                      {form.photo && (
                        <span
                          className="absolute -bottom-1 -right-1 size-4 rounded-full bg-tealdeep ring-2 ring-background shadow-xs"
                          title="Photo Uploaded"
                        />
                      )}
                    </div>

                    <div className="flex-1 space-y-3 w-full">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/jpg"
                          onChange={handlePhotoSelect}
                          className="hidden"
                          id="admin-creator-photo-input"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          disabled={uploadingPhoto}
                          onClick={() => fileInputRef.current?.click()}
                          className="text-xs flex items-center gap-1.5 ring-1 ring-border bg-background hover:bg-secondary cursor-pointer"
                        >
                          {uploadingPhoto ? (
                            <>
                              <Loader2 className="size-3.5 animate-spin text-saffrondeep" />
                              <span>Uploading...</span>
                            </>
                          ) : (
                            <>
                              <Upload className="size-3.5 text-saffrondeep" />
                              <span>Upload New Photo</span>
                            </>
                          )}
                        </Button>

                        {form.photo && (
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={handleRemovePhoto}
                            className="text-xs text-rose hover:bg-rose/10 cursor-pointer flex items-center gap-1.5"
                          >
                            <Trash2 className="size-3.5" />
                            <span>Remove Photo</span>
                          </Button>
                        )}
                      </div>

                      {uploadError && (
                        <p className="text-xs text-rose font-medium">{uploadError}</p>
                      )}

                      <div>
                        <Field label="Or Direct Image URL" hint="Paste image CDN or public image URL">
                          <TextInput
                            value={form.photo || ""}
                            onChange={(e) =>
                              setForm((prev) => ({ ...prev, photo: e.target.value.trim() }))
                            }
                            placeholder="https://..."
                            className="font-mono text-xs"
                          />
                        </Field>
                      </div>
                    </div>
                  </div>
                </div>

                {/* NAME & DISPLAY NAME */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Full Name" hint="Official name of the creator">
                    <TextInput
                      value={form.name}
                      onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                      placeholder="e.g. Aditi Sharma"
                      required
                    />
                  </Field>

                  <Field label="Display / Stage Name" hint="Shown on card badges / channel">
                    <TextInput
                      value={form.displayName || ""}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, displayName: e.target.value }))
                      }
                      placeholder="e.g. aditi.eats"
                    />
                  </Field>
                </div>

                {/* BIRTH DATE, GENDER, STATUS, FEATURED */}
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Birth Date" hint="YYYY-MM-DD">
                    <TextInput
                      type="date"
                      value={form.birthDate || ""}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, birthDate: e.target.value || undefined }))
                      }
                    />
                  </Field>

                  <Field label="Gender">
                    <select
                      value={form.gender || ""}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, gender: e.target.value || undefined }))
                      }
                      className="w-full rounded-2xl bg-background px-4 py-3 text-sm ring-1 ring-border focus:ring-2 focus:ring-primary focus:outline-hidden"
                    >
                      <option value="">Select Gender</option>
                      {GENDERS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Directory Status">
                    <select
                      value={form.status}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          status: e.target.value as CreatorStatus,
                        }))
                      }
                      className="w-full rounded-2xl bg-background px-4 py-3 text-sm ring-1 ring-border focus:ring-2 focus:ring-primary focus:outline-hidden"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>

                <div className="rounded-2xl border border-border/80 p-4 bg-secondary/10 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-foreground">Featured Creator Spotlight</p>
                    <p className="text-xs text-muted-foreground">
                      Featured creators appear highlighted at the top of directory searches.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={!!form.featured}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, featured: e.target.checked }))
                      }
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-secondary peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary ring-1 ring-border"></div>
                  </label>
                </div>
              </div>
            )}

            {/* ── TAB: LOCATION & BIO ── */}
            {activeTab === "location" && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Locality / Area" hint="e.g. Bandra West, Thane West">
                    <TextInput
                      value={form.locality}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, locality: e.target.value }))
                      }
                      placeholder="e.g. Bandra West"
                    />
                  </Field>

                  <Field label="City" hint="City name">
                    <TextInput
                      value={form.city}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, city: e.target.value }))
                      }
                      placeholder="e.g. Mumbai"
                      list="admin-city-list"
                    />
                    <datalist id="admin-city-list">
                      {CITIES.map((city) => (
                        <option key={city} value={city} />
                      ))}
                    </datalist>
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="State" hint="e.g. Maharashtra">
                    <TextInput
                      value={form.state}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, state: e.target.value }))
                      }
                      placeholder="e.g. Maharashtra"
                    />
                  </Field>

                  <Field label="Pincode" hint="6-digit postal code">
                    <TextInput
                      value={form.pincode}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, pincode: e.target.value }))
                      }
                      placeholder="e.g. 400050"
                    />
                  </Field>
                </div>

                <Field label="About Creator / Bio" hint="Public profile bio description">
                  <TextArea
                    value={form.about}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, about: e.target.value }))
                    }
                    rows={4}
                    placeholder="Tell brands about creator's niche, tone, audience and experience..."
                  />
                </Field>
              </div>
            )}

            {/* ── TAB: SOCIALS & REACH ── */}
            {activeTab === "social" && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Instagram Handle" hint="Without or with @">
                    <TextInput
                      value={form.instagram}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, instagram: e.target.value }))
                      }
                      placeholder="@username"
                    />
                  </Field>

                  <Field label="Followers Count" hint="500 to 300,000 (300K)">
                    <TextInput
                      type="number"
                      min={500}
                      max={300000}
                      value={form.followers}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          followers: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      placeholder="e.g. 25000"
                    />
                  </Field>
                </div>

                {/* OTHER SOCIAL CHANNELS */}
                <div className="rounded-2xl border border-border/80 p-4 bg-secondary/15 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Other Social Media Platforms
                    </h3>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={handleAddSocial}
                      className="text-xs flex items-center gap-1.5 ring-1 ring-border bg-background hover:bg-secondary cursor-pointer"
                    >
                      <Plus className="size-3.5 text-saffrondeep" />
                      Add Channel
                    </Button>
                  </div>

                  {(!form.otherSocials || form.otherSocials.length === 0) ? (
                    <p className="text-xs text-muted-foreground py-2">
                      No other social links added. Click "+ Add Channel" to link YouTube, Twitter, etc.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {form.otherSocials.map((soc, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <select
                            value={soc.platform}
                            onChange={(e) =>
                              handleUpdateSocial(idx, "platform", e.target.value)
                            }
                            className="rounded-xl bg-background px-3 py-2 text-xs font-semibold ring-1 ring-border w-32 focus:ring-2 focus:ring-primary focus:outline-hidden"
                          >
                            <option value="YouTube">YouTube</option>
                            <option value="Facebook">Facebook</option>
                            <option value="Twitter / X">Twitter / X</option>
                            <option value="LinkedIn">LinkedIn</option>
                            <option value="Snapchat">Snapchat</option>
                            <option value="Pinterest">Pinterest</option>
                            <option value="Blog">Blog</option>
                            <option value="Other">Other</option>
                          </select>

                          <TextInput
                            value={soc.handle}
                            onChange={(e) =>
                              handleUpdateSocial(idx, "handle", e.target.value)
                            }
                            placeholder="Handle or URL"
                            className="flex-1 text-xs"
                          />

                          <Button
                            type="button"
                            variant="ghost"
                            onClick={() => handleRemoveSocial(idx)}
                            className="size-8 p-0 text-rose hover:bg-rose/10 flex items-center justify-center shrink-0"
                          >
                            <X className="size-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── TAB: PRICING & COLLABS ── */}
            {activeTab === "pricing" && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    label="Starting Rate (₹)"
                    hint={
                      form.collabType === "Barter"
                        ? "Optional for Barter collaborations (up to ₹1,00,000)"
                        : "₹0 to ₹1,00,000 base collaboration fee"
                    }
                  >
                    <div className="relative">
                      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-muted-foreground font-semibold">
                        ₹
                      </div>
                      <TextInput
                        type="number"
                        min={0}
                        max={100000}
                        value={form.startingPrice}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            startingPrice: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="pl-8 font-mono font-semibold"
                        placeholder="e.g. 2000"
                      />
                    </div>
                  </Field>

                  <Field label="Collab Mode">
                    <select
                      value={form.collabType}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          collabType: e.target.value as (typeof COLLAB_TYPES)[number],
                        }))
                      }
                      className="w-full rounded-2xl bg-background px-4 py-3 text-sm ring-1 ring-border focus:ring-2 focus:ring-primary focus:outline-hidden"
                    >
                      {COLLAB_TYPES.map((ct) => (
                        <option key={ct} value={ct}>
                          {ct} Collaboration
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Accepts Barter / Products">
                    <select
                      value={form.acceptsProducts}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          acceptsProducts: e.target.value as "Yes" | "No" | "Depends",
                        }))
                      }
                      className="w-full rounded-2xl bg-background px-4 py-3 text-sm ring-1 ring-border focus:ring-2 focus:ring-primary focus:outline-hidden"
                    >
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                      <option value="Depends">Depends</option>
                    </select>
                  </Field>

                  <Field label="Barter / Product Notes" hint="Optional details on barter terms">
                    <TextInput
                      value={form.acceptsProductsDetails || ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          acceptsProductsDetails: e.target.value || undefined,
                        }))
                      }
                      placeholder="e.g. Depends on product value (> ₹1,500)"
                    />
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Turnaround Delivery Time">
                    <select
                      value={form.turnaround}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, turnaround: e.target.value }))
                      }
                      className="w-full rounded-2xl bg-background px-4 py-3 text-sm ring-1 ring-border focus:ring-2 focus:ring-primary focus:outline-hidden"
                    >
                      {TURNAROUNDS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field label="Travel Range for Shoots">
                    <select
                      value={form.travelRange || ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          travelRange: e.target.value || undefined,
                          travels: !!e.target.value,
                        }))
                      }
                      className="w-full rounded-2xl bg-background px-4 py-3 text-sm ring-1 ring-border focus:ring-2 focus:ring-primary focus:outline-hidden"
                    >
                      <option value="">Doesn&apos;t travel (Studio / Home only)</option>
                      {TRAVEL_RANGES.map((tr) => (
                        <option key={tr} value={tr}>
                          {tr}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              </div>
            )}

            {/* ── TAB: CATEGORIES & FORMATS ── */}
            {activeTab === "categories" && (
              <div className="space-y-5">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-2">
                    Primary Niche / Categories ({form.categories?.length || 0} selected)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {CATEGORIES.map((cat) => {
                      const isSel = form.categories?.includes(cat);
                      return (
                        <Chip
                          key={cat}
                          label={cat}
                          selected={isSel}
                          onClick={() => toggleArrayItem("categories", cat)}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 border-t border-border/60">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-2">
                    Content Formats ({form.contentTypes?.length || 0} selected)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {CONTENT_TYPES.map((ct) => {
                      const isSel = form.contentTypes?.includes(ct);
                      return (
                        <Chip
                          key={ct}
                          label={ct}
                          selected={isSel}
                          tone="accent"
                          onClick={() => toggleArrayItem("contentTypes", ct)}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 border-t border-border/60">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-2">
                    Languages ({form.languages?.length || 0} selected)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {LANGUAGES.map((lang) => {
                      const isSel = form.languages?.includes(lang);
                      return (
                        <Chip
                          key={lang}
                          label={lang}
                          selected={isSel}
                          onClick={() => toggleArrayItem("languages", lang)}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* ── TAB: CONTACT INFO ── */}
            {activeTab === "contact" && (
              <div className="space-y-4">
                <div className="rounded-2xl border border-border/80 p-4 bg-secondary/15">
                  <p className="text-xs text-muted-foreground">
                    Direct contact channels are unlocked by registered businesses on Influencer Dhundo.
                  </p>
                </div>

                <Field label="Mobile / Phone Number" hint="Primary phone with country code">
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted-foreground">
                      <Phone className="size-4" />
                    </div>
                    <TextInput
                      value={form.contact?.phone || ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          contact: { ...prev.contact, phone: e.target.value },
                        }))
                      }
                      className="pl-10"
                      placeholder="+91 98200 11223"
                    />
                  </div>
                </Field>

                <Field label="WhatsApp Number" hint="WhatsApp chat link target">
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted-foreground">
                      <Phone className="size-4" />
                    </div>
                    <TextInput
                      value={form.contact?.whatsapp || ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          contact: { ...prev.contact, whatsapp: e.target.value },
                        }))
                      }
                      className="pl-10"
                      placeholder="+91 98200 11223"
                    />
                  </div>
                </Field>

                <Field label="Email Address" hint="Contact email">
                  <div className="relative">
                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-muted-foreground">
                      <Mail className="size-4" />
                    </div>
                    <TextInput
                      type="email"
                      value={form.contact?.email || ""}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          contact: { ...prev.contact, email: e.target.value },
                        }))
                      }
                      className="pl-10"
                      placeholder="creator@example.com"
                    />
                  </div>
                </Field>
              </div>
            )}
          </div>

          {/* Modal Action Footer */}
          <div className="flex items-center justify-between border-t border-border/80 px-6 py-4 bg-secondary/30 shrink-0 gap-3">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={saving}
              className="text-xs"
            >
              Cancel
            </Button>

            <div className="flex items-center gap-2">
              <Button
                type="submit"
                disabled={saving || saveSuccess}
                className="text-xs px-5 py-2.5 font-semibold flex items-center gap-2 bg-foreground text-background hover:bg-foreground/90 transition-all shadow-md cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : saveSuccess ? (
                  <>
                    <Check className="size-3.5 text-tealdeep" />
                    <span>Saved!</span>
                  </>
                ) : (
                  <>
                    <Check className="size-3.5" />
                    <span>Save Changes</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}



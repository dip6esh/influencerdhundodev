export const CATEGORIES = [
  "Food",
  "Fashion",
  "Beauty",
  "Fitness",
  "Lifestyle",
  "Travel",
  "Technology",
  "Finance",
  "Education",
  "Parenting",
  "Couple",
  "Gaming",
  "Automobile",
  "Wedding",
  "Photography",
  "Real Estate",
  "Home & Interior",
  "Entertainment",
  "Comedy",
  "Music",
  "Events",
  "Other",
] as const;

export const CONTENT_TYPES = [
  "Reels",
  "Stories",
  "Posts",
  "UGC",
  "Photography",
  "Event coverage",
  "Other",
] as const;

export const LANGUAGES = [
  "Assamese",
  "Bengali",
  "Bhojpuri",
  "Dogri",
  "English",
  "Gujarati",
  "Hindi",
  "Kannada",
  "Kashmiri",
  "Konkani",
  "Maithili",
  "Malayalam",
  "Marathi",
  "Meitei",
  "Odia",
  "Punjabi",
  "Rajasthani",
  "Sanskrit",
  "Tamil",
  "Telugu",
  "Urdu",
] as const;

export const COLLAB_TYPES = ["Paid", "Barter", "Both"] as const;

export function formatCollabType(collabType?: string): string {
  if (collabType === "Both") return "Paid & Barter";
  return collabType || "Paid";
}

export const GENDERS = [
  "Female",
  "Male",
  "Non-binary / Other",
  "Prefer not to say",
] as const;

export const TRAVEL_RANGES = [
  "Up to 2 km",
  "Up to 5 km",
  "Up to 10 km",
  "Up to 20 km",
  "Anywhere within my city",
] as const;

export const TURNAROUNDS = ["Same day", "1–2 days", "3–5 days", "5–7 days", "7+ days"] as const;

export const CITIES = [
  "Agartala",
  "Agra",
  "Ahmedabad",
  "Ajmer",
  "Akola",
  "Aligarh",
  "Amravati",
  "Amritsar",
  "Anand",
  "Asansol",
  "Aurangabad",
  "Bangalore",
  "Bareilly",
  "Belagavi",
  "Bengaluru",
  "Bhagalpur",
  "Bharatpur",
  "Bhavnagar",
  "Bhilai",
  "Bhilwara",
  "Bhiwandi",
  "Bhopal",
  "Bhubaneswar",
  "Bikaner",
  "Bilaspur",
  "Bokaro",
  "Chandigarh",
  "Chennai",
  "Coimbatore",
  "Cuttack",
  "Dehradun",
  "Delhi",
  "Dhanbad",
  "Dharwad",
  "Durg",
  "Durgapur",
  "Erode",
  "Faridabad",
  "Firozabad",
  "Gandhinagar",
  "Gaya",
  "Ghaziabad",
  "Gorakhpur",
  "Greater Noida",
  "Guntur",
  "Gurugram",
  "Guwahati",
  "Gwalior",
  "Haldia",
  "Haridwar",
  "Hisar",
  "Hubballi",
  "Hyderabad",
  "Imphal",
  "Indore",
  "Jabalpur",
  "Jaipur",
  "Jalandhar",
  "Jammu",
  "Jamnagar",
  "Jamshedpur",
  "Jhansi",
  "Jodhpur",
  "Junagadh",
  "Kanpur",
  "Karnal",
  "Kochi",
  "Kolhapur",
  "Kollam",
  "Kota",
  "Kottayam",
  "Kozhikode",
  "Kurnool",
  "Latur",
  "Lucknow",
  "Ludhiana",
  "Madurai",
  "Malegaon",
  "Mangaluru",
  "Mathura",
  "Meerut",
  "Mohali",
  "Moradabad",
  "Mumbai",
  "Muzaffarpur",
  "Mysuru",
  "Nadiad",
  "Nagercoil",
  "Nagpur",
  "Nanded",
  "Nashik",
  "Navi Mumbai",
  "Nellore",
  "Noida",
  "Panipat",
  "Patiala",
  "Patna",
  "Pimpri-Chinchwad",
  "Pondicherry",
  "Puducherry",
  "Pune",
  "Raigad",
  "Raipur",
  "Rajahmundry",
  "Rajkot",
  "Ranchi",
  "Ratlam",
  "Rohtak",
  "Rourkela",
  "Sagar",
  "Saharanpur",
  "Salem",
  "Sangli",
  "Satara",
  "Shillong",
  "Shimla",
  "Siliguri",
  "Solapur",
  "Srinagar",
  "Surat",
  "Thane",
  "Thanjavur",
  "Thiruvananthapuram",
  "Thrissur",
  "Tiruchirappalli",
  "Tirunelveli",
  "Tirupati",
  "Tumakuru",
  "Udaipur",
  "Ujjain",
  "Vadodara",
  "Varanasi",
  "Vasai-Virar",
  "Vellore",
  "Vijayawada",
  "Visakhapatnam",
  "Warangal",
] as const;

export const STATES = [
  "Andhra Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
] as const;

export const SIZE_BANDS = [
  { label: "Under 1K", min: 0, max: 1000 },
  { label: "1K–10K", min: 1000, max: 10000 },
  { label: "10K–50K", min: 10000, max: 50000 },
  { label: "50K–150K", min: 50000, max: 150000 },
  { label: "150K–300K", min: 150000, max: 300000 },
  { label: "300K+", min: 300000, max: Infinity },
] as const;

export const BUDGET_BANDS = [
  { label: "Under ₹1,000", max: 1000 },
  { label: "Under ₹5,000", max: 5000 },
  { label: "Under ₹15,000", max: 15000 },
  { label: "Under ₹50,000", max: 50000 },
  { label: "Under ₹1,00,000", max: 100000 },
  { label: "Any budget", max: Infinity },
] as const;

export const PLANS = [
  { id: "1m", duration: "1 Month", price: 799, note: "Try it out" },
  { id: "3m", duration: "3 Months", price: 1999, note: "Most popular" },
  { id: "6m", duration: "6 Months", price: 3398, note: "Better value" },
  { id: "1y", duration: "1 Year", price: 7996, note: "Best value" },
] as const;

export const PROMO_CODE_3DAYS = "TRYFREE3DAYS";

export function getSubscriptionDurationMs(planId?: string, duration?: string): number {
  if (planId === "trial-3d" || duration?.toLowerCase().includes("3 day")) {
    return 3 * 24 * 60 * 60 * 1000;
  }
  if (planId === "1m" || duration?.toLowerCase().includes("1 month")) {
    return 30 * 24 * 60 * 60 * 1000;
  }
  if (planId === "3m" || duration?.toLowerCase().includes("3 month")) {
    return 90 * 24 * 60 * 60 * 1000;
  }
  if (planId === "6m" || duration?.toLowerCase().includes("6 month")) {
    return 180 * 24 * 60 * 60 * 1000;
  }
  if (planId === "1y" || duration?.toLowerCase().includes("1 year")) {
    return 365 * 24 * 60 * 60 * 1000;
  }
  return 30 * 24 * 60 * 60 * 1000;
}

export type SubscriptionLike = {
  id?: string | undefined;
  creatorId: string;
  planId?: string | undefined;
  duration?: string | undefined;
  price?: number | undefined;
  startedAt: string;
  expiresAt?: string | undefined;
  isTrial?: boolean | undefined;
  referralCodeUsed?: string | undefined;
  isQueued?: boolean | undefined;
  status?: string | undefined;
};

export function getSubscriptionExpiry(sub: {
  planId?: string | undefined;
  duration?: string | undefined;
  startedAt: string;
  expiresAt?: string | undefined;
}): Date {
  const started = new Date(sub.startedAt).getTime();
  const dur = getSubscriptionDurationMs(sub.planId, sub.duration);
  const calculatedExpiry = new Date(started + dur);

  if (sub.expiresAt) {
    const d = new Date(sub.expiresAt);
    if (!isNaN(d.getTime())) {
      const isTrial = sub.planId === "trial-3d" || sub.duration?.toLowerCase().includes("3 day");
      if (isTrial) {
        // If stored trial expiresAt is abnormally large (> 4 days from start), use exact calculated trial duration
        if (d.getTime() - started > 4 * 24 * 60 * 60 * 1000) {
          return calculatedExpiry;
        }
      }
      return d;
    }
  }
  return calculatedExpiry;
}

export function isSubscriptionQueued(sub?: {
  startedAt?: string | undefined;
  expiresAt?: string | undefined;
  planId?: string | undefined;
  duration?: string | undefined;
  isQueued?: boolean | undefined;
  status?: string | undefined;
}): boolean {
  if (!sub) return false;
  const now = Date.now();
  const startTime = sub.startedAt ? new Date(sub.startedAt).getTime() : 0;
  // If start time is strictly in the future, it is definitely queued
  if (startTime > now) return true;
  // If start time has arrived, check if it has already expired
  const expiryTime = getSubscriptionExpiry(sub as any).getTime();
  if (expiryTime <= now) return false;
  // If startTime <= now and expiryTime > now, its scheduled time has arrived and it has naturally become active
  return false;
}

export function isSubscriptionActive(sub?: {
  planId?: string | undefined;
  duration?: string | undefined;
  startedAt: string;
  expiresAt?: string | undefined;
  isQueued?: boolean | undefined;
  status?: string | undefined;
}): boolean {
  if (!sub || !sub.startedAt) return false;
  if (isSubscriptionQueued(sub)) return false;
  const now = Date.now();
  const started = new Date(sub.startedAt).getTime();
  const expiry = getSubscriptionExpiry(sub).getTime();
  return now >= started && now < expiry;
}

export function getActiveSubscription<T extends SubscriptionLike>(
  subscriptions: T[],
  creatorId: string,
): T | undefined {
  const userSubs = subscriptions.filter((s) => s.creatorId === creatorId);
  // Find currently active subscription (started <= now < expiry and not queued)
  return userSubs.find((s) => isSubscriptionActive(s));
}

export function getQueuedSubscriptions<T extends SubscriptionLike>(
  subscriptions: T[],
  creatorId: string,
): T[] {
  return subscriptions
    .filter((s) => s.creatorId === creatorId && isSubscriptionQueued(s))
    .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime());
}

/** Generates a unique referral code for a creator based on their display name */
export function generateReferralCode(displayName: string): string {
  const initials = displayName
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase()
    .slice(0, 3)
    .padEnd(3, "X");
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `DHUNDO-${initials}${rand}`;
}

/** Returns a clean SEO-friendly profile URL slug based on the creator's full name */
export function getCreatorProfileSlug(creator: { id: string; name?: string; displayName?: string }): string {
  if (creator.name && creator.name.trim()) {
    const slug = creator.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (slug) return slug;
  }
  if (creator.displayName && creator.displayName.trim()) {
    const slug = creator.displayName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    if (slug) return slug;
  }
  return creator.id;
}

/** Builds the full referral URL for sharing */
export function getReferralUrl(referralCode: string): string {
  const base =
    typeof window !== "undefined" ? window.location.origin : "https://influencerdhundo.com";
  return `${base}/creator/register?ref=${encodeURIComponent(referralCode)}`;
}

/** Builds a WhatsApp share URL for the referral link */
export function getWhatsAppShareUrl(referralUrl: string, creatorName: string): string {
  const msg = encodeURIComponent(
    `Hey! I'm on Influencer Dhundo — a platform that connects local creators with local businesses. Create your free creator profile and start getting discovered!\n\nJoin using my link: ${referralUrl}`,
  );
  return `https://wa.me/?text=${msg}`;
}

/** Returns the subscription expiry date considering referral bonus days */
export function getEffectiveExpiry(
  sub: { planId?: string; duration?: string; startedAt: string } | undefined,
  subscriptionExpiresAt?: string | undefined,
  referralBonusDays?: number | undefined,
): Date | null {
  if (!sub && !subscriptionExpiresAt) return null;
  // If the DB has a stored expiry (with bonus days already baked in), use that
  if (subscriptionExpiresAt) {
    return new Date(subscriptionExpiresAt);
  }
  if (!sub) return null;
  const base = getSubscriptionExpiry(sub);
  const bonus = (referralBonusDays ?? 0) * 24 * 60 * 60 * 1000;
  return new Date(base.getTime() + bonus);
}

export function formatTimeRemaining(expiry: Date): string {
  const diff = expiry.getTime() - Date.now();
  if (diff <= 0) return "Expired";
  const days = Math.floor(diff / (24 * 60 * 60 * 1000));
  const hours = Math.floor((diff % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  if (days > 0) {
    return `${days}d ${hours}h left`;
  }
  const mins = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
  return `${hours}h ${mins}m left`;
}

export function calculateAge(birthDate?: string | null): number | null {
  if (!birthDate) return null;
  const birth = new Date(birthDate);
  if (isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

export const REPORT_REASONS = [
  "Fake profile",
  "Duplicate profile",
  "Wrong phone or WhatsApp",
  "Fake followers/views",
  "Scam or non-delivery",
  "Nudity or adult content",
  "Inactive account",
  "Other",
] as const;

export type CreatorStatus = "Draft" | "Inactive" | "Active" | "Expired" | "Suspended";

export type Creator = {
  id: string;
  name: string;
  displayName: string;
  photo: string;
  city: string;
  locality: string;
  state: string;
  pincode: string;
  followers: number;
  instagram: string;
  otherSocials: { platform: string; handle: string }[];
  categories: string[];
  contentTypes: string[];
  languages: string[];
  about: string;
  collabType: (typeof COLLAB_TYPES)[number];
  startingPrice: number;
  travels: boolean;
  travelRange?: string | undefined;
  acceptsProducts: "Yes" | "No" | "Depends";
  acceptsProductsDetails?: string | undefined;
  turnaround: string;
  status: CreatorStatus;
  featured?: boolean | undefined;
  birthDate?: string | undefined;
  gender?: (typeof GENDERS)[number] | string | undefined;
  contact: { phone: string; whatsapp: string; email: string };
  // Referral system
  referralCode?: string | undefined;
  referredBy?: string | undefined; // creator id of referrer
  trialStartedAt?: string | undefined;
  subscriptionExpiresAt?: string | undefined;
  referralBonusDays?: number | undefined;
  specialReferralProgram?: SpecialReferralProgram | undefined;
  createdAt?: string | undefined;
};

// ── Special Monetized Referral Program Types ──────────────────────────────────
export interface PayoutDetails {
  upiId: string;
  accountHolderName: string;
  accountNumber: string;
  bankAccountNumber?: string | undefined; // alias for accountNumber
  bankName: string;
  branchName?: string | undefined;
  ifscCode: string;
}

export type SpecialReferralStatus = "none" | "pending" | "active" | "rejected" | "closed";

export interface SpecialReferralProgram {
  status: SpecialReferralStatus;
  appliedAt?: string | undefined;
  approvedAt?: string | undefined;
  rejectedAt?: string | undefined;
  reviewedAt?: string | undefined;
  closedAt?: string | undefined;
  rejectionReason?: string | undefined;
  payoutDetails: PayoutDetails;
  walletBalance: number; // Current withdrawable balance (INR)
  totalEarned: number; // Lifetime cash earned (INR)
  totalWithdrawn: number; // Lifetime cash paid out (INR)
}

export interface ReferralWithdrawalRequest {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorHandle?: string | undefined;
  creatorEmail?: string | undefined;
  amount: number;
  status: "pending" | "paid" | "rejected";
  payoutDetails: PayoutDetails;
  requestedAt: string;
  processedAt?: string | undefined;
  utrNumber?: string | undefined;
  transactionReference?: string | undefined; // alias for utrNumber
  adminNote?: string | undefined;
  adminNotes?: string | undefined; // alias for adminNote
}

/**
 * Calculates cash commission for referrers enrolled in the special program.
 * Policy: 10% of the net cash actually paid by the referred creator on their first paid plan.
 * Renewals do not grant additional rewards.
 */
export function calculateReferralCashCommission(netPaidPrice: number): number {
  if (typeof netPaidPrice !== "number" || isNaN(netPaidPrice) || netPaidPrice <= 0) {
    return 0;
  }
  return Math.round(netPaidPrice * 0.1);
}

export const CREATORS: Creator[] = [];

export function formatFollowers(n: number) {
  if (n >= 100000) return `${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
  return `${n}`;
}

export function formatPrice(n: number) {
  return `₹${n.toLocaleString("en-IN")}`;
}

export type Filters = {
  city: string;
  locality: string;
  pincode: string;
  category: string;
  otherCategory?: string | undefined;
  followerRange: [number, number];
  budgetRange: [number, number];
  contentTypes: string[];
  collabType: string;
  language: string;
  travel: string;
  products: string;
  gender?: string | undefined;
  fastTurnaround?: boolean | undefined;
};

export const EMPTY_FILTERS: Filters = {
  city: "",
  locality: "",
  pincode: "",
  category: "",
  otherCategory: "",
  followerRange: [500, 300000],
  budgetRange: [0, 100000],
  contentTypes: [],
  collabType: "",
  language: "",
  travel: "",
  products: "",
  gender: "",
  fastTurnaround: false,
};

export function filterCreators(creators: Creator[], f: Filters) {
  const now = Date.now();
  return creators.filter((c) => {
    // 1. Strict Active Status & Expiration Guard
    if (c.status !== "Active") return false;
    const expTime = c.subscriptionExpiresAt ? new Date(c.subscriptionExpiresAt).getTime() : 0;
    if (expTime > 0 && expTime <= now) return false;

    if (f.city && c.city !== f.city) return false;
    if (f.locality && !c.locality.toLowerCase().includes(f.locality.trim().toLowerCase()))
      return false;
    if (f.pincode && !c.pincode.startsWith(f.pincode.trim())) return false;
    if (f.category) {
      if (f.category === "Other") {
        if (f.otherCategory && f.otherCategory.trim()) {
          const query = f.otherCategory.trim().toLowerCase();
          const match =
            c.categories.some((cat) => cat.toLowerCase().includes(query)) ||
            c.about.toLowerCase().includes(query) ||
            c.categories.includes("Other");
          if (!match) return false;
        } else {
          if (!c.categories.includes("Other")) return false;
        }
      } else {
        if (!c.categories.includes(f.category)) return false;
      }
    }
    if (f.contentTypes.length && !f.contentTypes.some((x) => c.contentTypes.includes(x)))
      return false;
    if (f.language && !c.languages.includes(f.language)) return false;
    if (f.followerRange) {
      const [min, max] = f.followerRange;
      if (c.followers < min) return false;
      if (max < 300000 && c.followers > max) return false;
    }
    if (f.collabType !== "Barter" && f.budgetRange) {
      const [min, max] = f.budgetRange;
      if (c.startingPrice < min) return false;
      if (max < 100000 && c.startingPrice > max) return false;
    }
    if (f.collabType) {
      if (
        f.collabType === "Both"
          ? c.collabType !== "Both"
          : !(c.collabType === f.collabType || c.collabType === "Both")
      )
        return false;
    }
    if (f.travel === "Travels for collaborations" && !c.travels) return false;
    if (f.travel === "Does not travel" && c.travels) return false;
    if (f.products === "Accepts products" && c.acceptsProducts !== "Yes") return false;
    if (f.products === "Doesn't accept products" && c.acceptsProducts !== "No") return false;
    if (f.products === "Depends" && c.acceptsProducts !== "Depends") return false;
    if (f.gender && c.gender !== f.gender) return false;
    if (f.fastTurnaround) {
      const t = (c.turnaround || "").toLowerCase();
      const isFast =
        t.includes("same day") ||
        t.includes("1–2") ||
        t.includes("1-2") ||
        t.includes("24 hour");
      if (!isFast) return false;
    }
    return true;
  });
}

/**
 * Normalizes an Instagram input string (which may be a username, @handle,
 * or full URL with query parameters/tracking strings) into a clean username.
 * Example inputs handled:
 * - "abeyarchit" -> "abeyarchit"
 * - "@abeyarchit" -> "abeyarchit"
 * - "https://www.instagram.com/abeyarchit?stkn=MW1yZDdwMGt6bjFnZA%3D%3D&utm_source=qr]" -> "abeyarchit"
 * - "https://instagram.com/abeyarchit/" -> "abeyarchit"
 * - "instagram.com/abeyarchit" -> "abeyarchit"
 */
export function normalizeInstagramHandle(input?: string | null): string {
  if (!input) return "";
  let clean = input.trim();
  // Strip enclosing quotes, brackets, parentheses, trailing punctuation
  clean = clean.replace(/^[@\s"'\(\[]+|[@\s"'\]\)\.,;]+$/g, "");

  if (!clean) return "";

  try {
    const urlCandidate =
      clean.startsWith("http://") || clean.startsWith("https://")
        ? clean
        : clean.includes("instagram.com")
          ? `https://${clean}`
          : "";

    if (urlCandidate) {
      const parsed = new URL(urlCandidate);
      const segments = parsed.pathname.split("/").filter(Boolean);
      const firstSegment = segments[0];
      if (firstSegment) {
        const segment = firstSegment.replace(/^@/, "").trim();
        return segment.replace(/[^a-zA-Z0-9._]/g, "");
      }
    }
  } catch {
    const match = clean.match(/instagram\.com\/([a-zA-Z0-9._]+)/i);
    const matchedHandle = match?.[1];
    if (matchedHandle) {
      return matchedHandle.replace(/[^a-zA-Z0-9._]/g, "");
    }
  }

  // If it's a simple handle or contains query strings
  const firstPart = clean.replace(/^@+/, "").split(/[?#/\s]/)[0] ?? "";
  return firstPart.replace(/[^a-zA-Z0-9._]/g, "");
}

/**
 * Returns a valid Instagram profile URL.
 */
export function getInstagramUrl(input?: string | null): string {
  const handle = normalizeInstagramHandle(input);
  return handle ? `https://www.instagram.com/${handle}/` : "https://www.instagram.com";
}

/**
 * Returns a formatted Instagram handle (e.g. "@username").
 */
export function formatInstagramHandle(input?: string | null): string {
  const handle = normalizeInstagramHandle(input);
  return handle ? `@${handle}` : "";
}

/**
 * List of verified, trusted personal consumer email domains.
 * Custom domains, disposable/throwaway, and unverified business domains are blocked.
 */
export const TRUSTED_EMAIL_DOMAINS = [
  // Google
  "gmail.com",
  "googlemail.com",
  // Microsoft
  "outlook.com",
  "outlook.in",
  "hotmail.com",
  "hotmail.co.in",
  "live.com",
  "live.in",
  "msn.com",
  // Yahoo
  "yahoo.com",
  "yahoo.co.in",
  "yahoo.in",
  "ymail.com",
  "rocketmail.com",
  // Apple
  "icloud.com",
  "me.com",
  "mac.com",
  // Trusted Standard Providers
  "zoho.com",
  "zoho.in",
  "proton.me",
  "protonmail.com",
  "rediffmail.com",
  "aol.com",
  "gmx.com",
  "mail.com",
] as const;

/**
 * Validates that an email address has a valid format and is from a trusted domain.
 */
export function validateTrustedEmail(email?: string | null): { valid: boolean; error?: string; suggestion?: string } {
  if (!email || !email.trim()) {
    return { valid: false, error: "Please enter your email address." };
  }

  const clean = email.trim().toLowerCase();

  // Basic syntax check
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(clean)) {
    return { valid: false, error: "Please enter a valid email address (e.g. name@gmail.com)." };
  }

  const parts = clean.split("@");
  if (parts.length !== 2 || !parts[1]) {
    return { valid: false, error: "Please enter a valid email address." };
  }

  const domain = parts[1].toLowerCase();

  // Common typo checks for helpful suggestions
  const typoSuggestions: Record<string, string> = {
    "gnail.com": "gmail.com",
    "gmai.com": "gmail.com",
    "gamil.com": "gmail.com",
    "gmial.com": "gmail.com",
    "gmaill.com": "gmail.com",
    "gmaik.com": "gmail.com",
    "gmaol.com": "gmail.com",
    "yaho.com": "yahoo.com",
    "yahooo.com": "yahoo.com",
    "yhaoo.com": "yahoo.com",
    "outlok.com": "outlook.com",
    "outloo.com": "outlook.com",
    "hotmial.com": "hotmail.com",
    "hotmaill.com": "hotmail.com",
    "icld.com": "icloud.com",
    "zohomail.com": "zoho.com",
  };

  const isTrusted = TRUSTED_EMAIL_DOMAINS.includes(
    domain as (typeof TRUSTED_EMAIL_DOMAINS)[number],
  );

  if (!isTrusted) {
    if (typoSuggestions[domain]) {
      return {
        valid: false,
        error: `Invalid email domain '@${domain}'. Did you mean '@${typoSuggestions[domain]}'?`,
        suggestion: `${parts[0]}@${typoSuggestions[domain]}`,
      };
    }
    return {
      valid: false,
      error: `Domain '@${domain}' is not allowed. Only trusted providers like @gmail.com, @yahoo.com, @outlook.com, @icloud.com, @zoho.com are accepted.`,
    };
  }

  return { valid: true };
}

/**
 * Clean display name for creators that prevents raw email addresses
 * or "Incomplete Profile" strings from breaking headings and UI layouts.
 */
export function getCreatorDisplayName(
  creator?: {
    name?: string | null | undefined;
    displayName?: string | null | undefined;
    instagram?: string | null | undefined;
    status?: string | null | undefined;
  } | null,
): string {
  if (!creator) return "Creator";
  const rawName = (creator.name || "").trim();
  const rawDisplay = (creator.displayName || "").trim();
  const rawInstagram = (creator.instagram || "").trim();

  // If valid name exists and is not an email address or placeholder
  if (rawName && !rawName.includes("@") && rawName.toLowerCase() !== "incomplete profile") {
    return rawName;
  }
  // If valid displayName exists and is not an email address or placeholder
  if (rawDisplay && !rawDisplay.includes("@") && rawDisplay.toLowerCase() !== "incomplete profile") {
    return rawDisplay;
  }
  // If instagram handle exists and isn't an email
  if (rawInstagram && !rawInstagram.includes("@gmail") && !rawInstagram.includes("@yahoo")) {
    return rawInstagram.startsWith("@") ? rawInstagram : `@${rawInstagram}`;
  }
  return creator.status === "Draft" ? "New Creator" : "Creator";
}

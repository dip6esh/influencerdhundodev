import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Creator, CreatorStatus, SpecialReferralProgram, ReferralWithdrawalRequest } from "./directory-data";
import type { BusinessAccount, Report, Subscription } from "./app-state";
import { compressImage } from "./image-compression";

export const SUPABASE_URL =
  import.meta.env["VITE_SUPABASE_URL"] || "https://ixfcoilswyagwifaronh.supabase.co";

export const SUPABASE_ANON_KEY =
  import.meta.env["VITE_SUPABASE_ANON_KEY"] ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml4ZmNvaWxzd3lhZ3dpZmFyb25oIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA4MzkwOTUsImV4cCI6MjEwNjQxNTA5NX0.1M5rC0is9q0dWdjC5bBDVWWVZo7BFLe0S7vKlWbFZBw";

export const supabase: SupabaseClient<any, "public", any> = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
    },
  },
);

// Database record types
export interface PaymentRecord {
  id: string;
  creatorId: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string | undefined;
  razorpaySignature?: string | undefined;
  amount: number;
  currency: string;
  planId: string;
  status: string;
  createdAt: string;
  promoCodeUsed?: string | undefined;
  referralCodeUsed?: string | undefined;
}

export interface CreatorRow {
  id: string;
  auth_user_id?: string | null;
  name: string;
  display_name: string;
  photo: string;
  city: string;
  locality: string;
  state: string;
  pincode: string;
  followers: number;
  instagram: string;
  other_socials: { platform: string; handle: string }[];
  categories: string[];
  content_types: string[];
  languages: string[];
  about: string;
  collab_type: "Paid" | "Barter" | "Both";
  starting_price: number;
  travels: boolean;
  travel_range?: string | null;
  accepts_products: "Yes" | "No" | "Depends";
  accepts_products_details?: string | null;
  turnaround: string;
  status: CreatorStatus;
  featured: boolean;
  birth_date?: string | null;
  gender?: string | null;
  contact: { phone: string; whatsapp: string; email: string };
  // Referral system
  referral_code?: string | null;
  referred_by?: string | null;
  trial_started_at?: string | null;
  subscription_expires_at?: string | null;
  referral_bonus_days?: number | null;
  special_referral_program?: SpecialReferralProgram | null;
  created_at?: string;
  updated_at?: string;
}

export function creatorToRow(c: Creator, authUserId?: string): CreatorRow {
  const cleanId = (c.id || "").trim().toLowerCase().replace(/[^a-z0-9-]+/g, "").replace(/^-+|-+$/g, "");
  const targetId = cleanId || c.id;

  let prog = c.specialReferralProgram;
  if (!prog && typeof window !== "undefined" && targetId) {
    try {
      const cached = localStorage.getItem(`dhundo_special_prog_${targetId}`);
      if (cached) prog = JSON.parse(cached);
    } catch {
      // ignore
    }
  } else if (prog && typeof window !== "undefined" && targetId) {
    try {
      localStorage.setItem(`dhundo_special_prog_${targetId}`, JSON.stringify(prog));
    } catch {
      // ignore
    }
  }

  return {
    id: targetId,
    ...(authUserId ? { auth_user_id: authUserId } : {}),
    name: (c.name || "").trim(),
    display_name: (c.displayName || c.name || "").trim(),
    photo: (c.photo || "").trim(),
    city: (c.city || "").trim(),
    locality: (c.locality || "").trim(),
    state: (c.state || "").trim(),
    pincode: (c.pincode || "").trim(),
    followers: c.followers || 0,
    instagram: (c.instagram || "").trim(),
    other_socials: c.otherSocials || [],
    categories: c.categories || [],
    content_types: c.contentTypes || [],
    languages: c.languages || [],
    about: (c.about || "").trim(),
    collab_type: c.collabType,
    starting_price: c.startingPrice || 0,
    travels: !!c.travels,
    travel_range: c.travelRange || null,
    accepts_products: c.acceptsProducts || "Depends",
    accepts_products_details: (c.acceptsProductsDetails || "").trim(),
    turnaround: (c.turnaround || "3–5 days").trim(),
    status: c.status || "Active",
    featured: !!c.featured,
    birth_date: c.birthDate || null,
    gender: c.gender || null,
    contact: {
      phone: (c.contact?.phone || "").trim(),
      whatsapp: (c.contact?.whatsapp || c.contact?.phone || "").trim(),
      email: (c.contact?.email || "").trim(),
    },
    referral_code: c.referralCode ? c.referralCode.trim() : null,
    referred_by: c.referredBy ? c.referredBy.trim() : null,
    trial_started_at: c.trialStartedAt ?? null,
    subscription_expires_at: c.subscriptionExpiresAt ?? null,
    referral_bonus_days: c.referralBonusDays ?? 0,
    special_referral_program: prog ?? null,
  };
}

export function rowToCreator(row: CreatorRow): Creator {
  let specialProg = (row as any).special_referral_program ?? undefined;
  if (!specialProg && typeof window !== "undefined" && row.id) {
    try {
      const cached = localStorage.getItem(`dhundo_special_prog_${row.id}`);
      if (cached) specialProg = JSON.parse(cached);
    } catch {
      // ignore
    }
  }

  return {
    id: row.id,
    name: row.name,
    displayName: row.display_name,
    photo: row.photo,
    city: row.city,
    locality: row.locality,
    state: row.state,
    pincode: row.pincode,
    followers: Number(row.followers) || 0,
    instagram: row.instagram,
    otherSocials: Array.isArray(row.other_socials) ? row.other_socials : [],
    categories: Array.isArray(row.categories) ? row.categories : [],
    contentTypes: Array.isArray(row.content_types) ? row.content_types : [],
    languages: Array.isArray(row.languages) ? row.languages : [],
    about: row.about,
    collabType: row.collab_type,
    startingPrice: Number(row.starting_price) || 0,
    travels: Boolean(row.travels),
    travelRange: row.travel_range ?? undefined,
    acceptsProducts: row.accepts_products || "Depends",
    acceptsProductsDetails:
      row.status === "Active" && row.accepts_products_details?.trim().startsWith("[")
        ? undefined
        : row.accepts_products_details ?? undefined,
    turnaround: row.turnaround || "3–5 days",
    status: row.status || "Active",
    featured: Boolean(row.featured),
    birthDate: row.birth_date ?? undefined,
    gender: row.gender ?? undefined,
    contact: row.contact || { phone: "", whatsapp: "", email: "" },
    referralCode: row.referral_code ?? undefined,
    referredBy: row.referred_by ?? undefined,
    trialStartedAt: row.trial_started_at ?? undefined,
    subscriptionExpiresAt: row.subscription_expires_at ?? undefined,
    referralBonusDays: row.referral_bonus_days ?? 0,
    specialReferralProgram: specialProg,
  };
}

// Public-safe creator columns (excludes private special referral wallet & banking data)
export const PUBLIC_CREATOR_SELECT =
  "id, name, display_name, photo, city, locality, state, pincode, followers, instagram, other_socials, categories, content_types, languages, about, collab_type, starting_price, travels, travel_range, accepts_products, accepts_products_details, turnaround, status, featured, birth_date, gender, contact, referral_code, referred_by, trial_started_at, subscription_expires_at, referral_bonus_days, created_at, updated_at";

// Supabase API service functions
export const supabaseDb = {
  /** Public directory fetch: fast, sanitized, excludes private financial wallet data */
  async fetchCreators(): Promise<Creator[] | null> {
    try {
      const { data, error } = await supabase
        .from("creators")
        .select(PUBLIC_CREATOR_SELECT)
        .order("created_at", { ascending: false });

      if (error) {
        console.warn("Supabase fetchCreators error:", error.message);
        return null;
      }
      return (data as unknown as CreatorRow[]).map(rowToCreator);
    } catch (e) {
      console.warn("Supabase fetchCreators exception:", e);
      return null;
    }
  },

  /** Admin-only fetch: retrieves full creator profile including special referral program & bank metadata */
  async fetchCreatorsForAdmin(): Promise<Creator[] | null> {
    try {
      const { data, error } = await supabase
        .from("creators")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        console.warn("Supabase fetchCreatorsForAdmin error:", error.message);
        return null;
      }
      return (data as CreatorRow[]).map(rowToCreator);
    } catch (e) {
      console.warn("Supabase fetchCreatorsForAdmin exception:", e);
      return null;
    }
  },

  /** Fetch single creator by ID with full private fields for their own dashboard session */
  async fetchCreatorById(id: string): Promise<Creator | null> {
    try {
      const { data, error } = await supabase
        .from("creators")
        .select("*")
        .eq("id", id)
        .limit(1);

      if (error || !data || data.length === 0) return null;
      return rowToCreator(data[0] as CreatorRow);
    } catch {
      return null;
    }
  },

  async upsertCreator(creator: Creator): Promise<boolean> {
    try {
      const row = creatorToRow(creator);
      const { error } = await supabase.from("creators").upsert(row);
      if (error) {
        console.warn("Supabase upsertCreator error:", error.message);
        return false;
      }
      return true;
    } catch (e) {
      console.warn("Supabase upsertCreator exception:", e);
      return false;
    }
  },

  async updateCreatorStatus(id: string, status: CreatorStatus): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("creators")
        .update({ status, updated_at: new Date().toISOString() })
        .eq("id", id);
      return !error;
    } catch (e) {
      console.warn("Supabase updateCreatorStatus error:", e);
      return false;
    }
  },

  async updateCreatorPhoto(id: string, photoUrl: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("creators")
        .update({ photo: photoUrl, updated_at: new Date().toISOString() })
        .eq("id", id);
      return !error;
    } catch (e) {
      console.warn("Supabase updateCreatorPhoto error:", e);
      return false;
    }
  },

  async toggleFeatured(id: string, featured: boolean): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("creators")
        .update({ featured, updated_at: new Date().toISOString() })
        .eq("id", id);
      return !error;
    } catch (e) {
      console.warn("Supabase toggleFeatured error:", e);
      return false;
    }
  },

  async deleteCreator(id: string): Promise<boolean> {
    try {
      const { error } = await supabase.from("creators").delete().eq("id", id);
      return !error;
    } catch (e) {
      console.warn("Supabase deleteCreator error:", e);
      return false;
    }
  },

  async addReport(
    report: Omit<Report, "id" | "at"> & { id: string; at: string },
  ): Promise<boolean> {
    try {
      const { error } = await supabase.from("reports").insert({
        id: report.id,
        creator_id: report.creatorId,
        reason: report.reason,
        details: report.details || "",
        at: report.at,
      });
      return !error;
    } catch (e) {
      console.warn("Supabase addReport error:", e);
      return false;
    }
  },

  async fetchReports(): Promise<Report[]> {
    try {
      const { data, error } = await supabase
        .from("reports")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) {
        console.warn("Supabase fetchReports error:", error.message);
        return [];
      }
      return (data || []).map((row) => ({
        id: row.id,
        creatorId: row.creator_id,
        reason: row.reason,
        details: row.details || undefined,
        at: row.at || row.created_at,
      }));
    } catch (e) {
      console.warn("Supabase fetchReports error:", e);
      return [];
    }
  },

  async deleteReport(id: string): Promise<boolean> {
    try {
      const { error } = await supabase.from("reports").delete().eq("id", id);
      return !error;
    } catch (e) {
      console.warn("Supabase deleteReport error:", e);
      return false;
    }
  },

  async addSubscription(sub: Subscription): Promise<boolean> {
    try {
      const { error } = await supabase.from("subscriptions").insert({
        creator_id: sub.creatorId,
        plan_id: sub.planId,
        duration: sub.duration,
        price: sub.price,
        started_at: sub.startedAt,
        expires_at: sub.expiresAt ?? null,
        is_trial: sub.isTrial ?? false,
        referral_code_used: sub.referralCodeUsed ?? null,
        is_queued: sub.isQueued ?? false,
        status: sub.status ?? (sub.isQueued ? "queued" : "active"),
        razorpay_order_id: sub.razorpayOrderId ?? null,
        razorpay_payment_id: sub.razorpayPaymentId ?? null,
      });
      return !error;
    } catch (e) {
      console.warn("Supabase addSubscription error:", e);
      return false;
    }
  },

  async updateSubscriptionStatus(
    id: string,
    status: "active" | "queued" | "expired",
    isQueued = false,
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("subscriptions")
        .update({ status, is_queued: isQueued })
        .eq("id", id);
      return !error;
    } catch (e) {
      console.warn("Supabase updateSubscriptionStatus error:", e);
      return false;
    }
  },

  /** Fetch all subscriptions for a creator from Supabase, ordered by most recent first. */
  async fetchSubscriptionsForCreator(creatorId: string): Promise<Subscription[]> {
    try {
      const { data, error } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("creator_id", creatorId)
        .order("created_at", { ascending: false });

      if (error || !data) return [];
      return data.map((row) => ({
        id: row.id as string | undefined,
        creatorId: row.creator_id as string,
        planId: row.plan_id as string,
        duration: row.duration as string,
        price: Number(row.price),
        startedAt: row.started_at as string,
        expiresAt: row.expires_at as string | undefined,
        isTrial: Boolean(row.is_trial),
        referralCodeUsed: row.referral_code_used as string | undefined,
        isQueued: Boolean(row.is_queued),
        status: (row.status as "active" | "queued" | "expired") || (row.is_queued ? "queued" : "active"),
        razorpayOrderId: (row.razorpay_order_id as string | undefined) ?? undefined,
        razorpayPaymentId: (row.razorpay_payment_id as string | undefined) ?? undefined,
      }));
    } catch (e) {
      console.warn("Supabase fetchSubscriptionsForCreator error:", e);
      return [];
    }
  },

  /** Fetch all subscriptions in the system, ordered by most recent first. */
  async fetchAllSubscriptions(): Promise<Subscription[]> {
    try {
      const { data, error } = await supabase
        .from("subscriptions")
        .select("*")
        .order("created_at", { ascending: false });

      if (error || !data) return [];
      return data.map((row) => ({
        id: row.id as string | undefined,
        creatorId: row.creator_id as string,
        planId: row.plan_id as string,
        duration: row.duration as string,
        price: Number(row.price),
        startedAt: row.started_at as string,
        expiresAt: row.expires_at as string | undefined,
        isTrial: Boolean(row.is_trial),
        referralCodeUsed: row.referral_code_used as string | undefined,
        isQueued: Boolean(row.is_queued),
        status: (row.status as "active" | "queued" | "expired") || (row.is_queued ? "queued" : "active"),
        razorpayOrderId: (row.razorpay_order_id as string | undefined) ?? undefined,
        razorpayPaymentId: (row.razorpay_payment_id as string | undefined) ?? undefined,
      }));
    } catch (e) {
      console.warn("Supabase fetchAllSubscriptions error:", e);
      return [];
    }
  },

  /** Fetch all payments audit records for a creator from Supabase, ordered by newest first. */
  async fetchPaymentsForCreator(creatorId: string): Promise<PaymentRecord[]> {
    try {
      const { data, error } = await supabase
        .from("payments")
        .select("*")
        .eq("creator_id", creatorId)
        .order("created_at", { ascending: false });

      if (error || !data) return [];
      return data.map((row) => ({
        id: row.id as string,
        creatorId: row.creator_id as string,
        razorpayOrderId: row.razorpay_order_id as string,
        razorpayPaymentId: (row.razorpay_payment_id as string) || undefined,
        razorpaySignature: (row.razorpay_signature as string) || undefined,
        amount: Number(row.amount),
        currency: (row.currency as string) || "INR",
        planId: row.plan_id as string,
        status: (row.status as string) || "captured",
        createdAt: row.created_at as string,
        promoCodeUsed: (row.promo_code_used as string) || (row.referral_code_used as string) || undefined,
        referralCodeUsed: (row.referral_code_used as string) || (row.promo_code_used as string) || undefined,
      }));
    } catch (e) {
      console.warn("Supabase fetchPaymentsForCreator error:", e);
      return [];
    }
  },

  /** Record a 100% promo / free pass redemption invoice in the payments audit table. */
  async recordPromoPayment(params: {
    creatorId: string;
    planId: string;
    promoCode?: string;
  }): Promise<PaymentRecord | null> {
    try {
      const codeUpper = (params.promoCode || "100OFF").trim().toUpperCase();
      const randomSuffix = Math.random().toString(36).substring(2, 7).toUpperCase();
      const orderRef = `PROMO-${codeUpper}-${randomSuffix}`;
      const paymentRef = `PASS-${codeUpper}-${randomSuffix}`;
      const payload = {
        creator_id: params.creatorId,
        razorpay_order_id: orderRef,
        razorpay_payment_id: paymentRef,
        razorpay_signature: "PROMO_DISCOUNT_100_VERIFIED",
        amount: 0,
        currency: "INR",
        plan_id: params.planId,
        status: "captured",
        promo_code_used: codeUpper,
        referral_code_used: codeUpper,
      };
      const { data, error } = await supabase.from("payments").insert([payload]).select().maybeSingle();
      if (error || !data) {
        console.warn("recordPromoPayment error:", error?.message);
        return null;
      }
      return {
        id: data.id as string,
        creatorId: data.creator_id as string,
        razorpayOrderId: data.razorpay_order_id as string,
        razorpayPaymentId: data.razorpay_payment_id as string,
        razorpaySignature: data.razorpay_signature as string,
        amount: 0,
        currency: "INR",
        planId: data.plan_id as string,
        status: "captured",
        createdAt: data.created_at as string,
        promoCodeUsed: codeUpper,
        referralCodeUsed: codeUpper,
      };
    } catch (e) {
      console.warn("recordPromoPayment exception:", e);
      return null;
    }
  },

  async saveBusinessAccount(
    business: BusinessAccount,
    authUserId?: string | null,
  ): Promise<boolean> {
    try {
      const payload: Record<string, unknown> = {
        name: business.name,
        business_name: business.businessName,
        mobile: business.mobile,
        email: business.email,
        updated_at: new Date().toISOString(),
      };
      if (authUserId || business.authUserId) {
        payload["auth_user_id"] = authUserId || business.authUserId;
      }
      const { error } = await supabase
        .from("business_accounts")
        .upsert(payload, { onConflict: "mobile" });
      if (error) {
        console.warn("Supabase saveBusinessAccount error:", error.message);
        return false;
      }
      return true;
    } catch (e) {
      console.warn("Supabase saveBusinessAccount error:", e);
      return false;
    }
  },

  async uploadCreatorPhoto(file: File, pathPrefix = "avatar"): Promise<string | null> {
    try {
      // 1. Automatically compress photo client-side (resizes to max 900x900 & converts to webp/jpeg)
      const processedFile = await compressImage(file, {
        maxWidth: 900,
        maxHeight: 900,
        quality: 0.82,
        targetMimeType: "image/webp",
      });

      const fileExt = processedFile.name.split(".").pop() || "webp";
      const cleanPrefix = pathPrefix.replace(/[^a-z0-9]/gi, "-").toLowerCase();
      const fileName = `${cleanPrefix}-${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("creator-photos")
        .upload(fileName, processedFile, {
          contentType: processedFile.type || "image/webp",
          cacheControl: "31536000",
          upsert: false,
        });

      if (uploadError) {
        console.warn("Supabase photo upload error:", uploadError.message);
        return null;
      }

      const { data } = supabase.storage.from("creator-photos").getPublicUrl(fileName);
      return data.publicUrl;
    } catch (e) {
      console.warn("Supabase photo upload exception:", e);
      return null;
    }
  },

  async findBusinessAccount(query: string): Promise<BusinessAccount | null> {
    try {
      const clean = query.trim();
      if (!clean) return null;
      const { data, error } = await supabase
        .from("business_accounts")
        .select("*")
        .or(`mobile.eq.${clean},email.ilike.${clean}`)
        .limit(1);

      if (error || !data || data.length === 0) return null;
      const row = data[0];
      return {
        id: row.id,
        authUserId: row.auth_user_id ?? undefined,
        name: row.name,
        businessName: row.business_name,
        mobile: row.mobile,
        email: row.email,
        createdAt: row.created_at ?? undefined,
        updatedAt: row.updated_at ?? undefined,
      };
    } catch (e) {
      console.warn("Supabase findBusinessAccount error:", e);
      return null;
    }
  },

  /** Check if a business account already exists with given phone or email */
  async findExistingBusinessByContact(params: {
    mobile?: string | undefined;
    email?: string | undefined;
    excludeAuthUserId?: string | undefined;
  }): Promise<{ exists: boolean; matchedField?: "mobile" | "email"; account?: BusinessAccount }> {
    try {
      const { mobile, email, excludeAuthUserId } = params;

      // 1. Check mobile
      if (mobile && mobile.trim()) {
        const cleanMobile = mobile.replace(/\D/g, "").slice(-10);
        if (cleanMobile.length === 10) {
          const { data: rows } = await supabase
            .from("business_accounts")
            .select("*")
            .or(`mobile.ilike.%${cleanMobile}%`)
            .limit(5);

          if (rows && rows.length > 0) {
            const match = rows.find((r) => !excludeAuthUserId || r.auth_user_id !== excludeAuthUserId);
            if (match) {
              return {
                exists: true,
                matchedField: "mobile",
                account: {
                  id: match.id,
                  authUserId: match.auth_user_id ?? undefined,
                  name: match.name,
                  businessName: match.business_name,
                  mobile: match.mobile,
                  email: match.email,
                },
              };
            }
          }
        }
      }

      // 2. Check email
      if (email && email.trim() && email.includes("@")) {
        const cleanEmail = email.trim().toLowerCase();
        const { data: rows } = await supabase
          .from("business_accounts")
          .select("*")
          .ilike("email", cleanEmail)
          .limit(5);

        if (rows && rows.length > 0) {
          const match = rows.find((r) => !excludeAuthUserId || r.auth_user_id !== excludeAuthUserId);
          if (match) {
            return {
              exists: true,
              matchedField: "email",
              account: {
                id: match.id,
                authUserId: match.auth_user_id ?? undefined,
                name: match.name,
                businessName: match.business_name,
                mobile: match.mobile,
                email: match.email,
              },
            };
          }
        }
      }

      return { exists: false };
    } catch (e) {
      console.warn("findExistingBusinessByContact error:", e);
      return { exists: false };
    }
  },

  async fetchAllBusinesses(): Promise<BusinessAccount[]> {
    try {
      const { data, error } = await supabase
        .from("business_accounts")
        .select("*")
        .order("created_at", { ascending: false });

      if (error || !data) {
        console.warn("Supabase fetchAllBusinesses error:", error?.message);
        return [];
      }
      return data.map((row) => ({
        id: row.id,
        authUserId: row.auth_user_id ?? undefined,
        name: row.name,
        businessName: row.business_name,
        mobile: row.mobile,
        email: row.email,
        createdAt: row.created_at ?? undefined,
        updatedAt: row.updated_at ?? undefined,
      }));
    } catch (e) {
      console.warn("Supabase fetchAllBusinesses error:", e);
      return [];
    }
  },


  // ── Business Auth ─────────────────────────────────────────────────────────

  /** Sign up a new business user with email + password via Supabase Auth */
  async signUpBusiness(
    email: string,
    password: string,
    businessData: { name: string; businessName: string; mobile: string },
  ): Promise<{ userId: string; hasSession: boolean } | { error: string }> {
    try {
      const redirectUrl =
        typeof window !== "undefined" ? `${window.location.origin}/business/signup` : undefined;

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            role: "business",
            name: businessData.name,
            business_name: businessData.businessName,
            mobile: businessData.mobile,
          },
          ...(redirectUrl ? { emailRedirectTo: redirectUrl } : {}),
        },
      });

      if (error) return { error: error.message };
      if (!data.user) return { error: "Sign-up failed. Please try again." };

      // Save into business_accounts table
      await this.saveBusinessAccount(
        {
          name: businessData.name,
          businessName: businessData.businessName,
          mobile: businessData.mobile,
          email: email,
          authUserId: data.user.id,
        },
        data.user.id,
      );

      return {
        userId: data.user.id,
        hasSession: !!data.session,
      };
    } catch (e) {
      return { error: String(e) };
    }
  },

  /** Sign in an existing business user with email + password */
  async signInBusiness(
    email: string,
    password: string,
  ): Promise<BusinessAccount | { error: string }> {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      if (!data.user) return { error: "Login failed. Please try again." };

      // Look up business account by auth_user_id
      const { data: rows, error: dbErr } = await supabase
        .from("business_accounts")
        .select("*")
        .eq("auth_user_id", data.user.id)
        .limit(1);

      if (!dbErr && rows && rows.length > 0) {
        const row = rows[0];
        return {
          id: row.id,
          authUserId: row.auth_user_id ?? undefined,
          name: row.name,
          businessName: row.business_name,
          mobile: row.mobile,
          email: row.email,
        };
      }

      // Fallback: match by email
      const { data: byEmail } = await supabase
        .from("business_accounts")
        .select("*")
        .ilike("email", email)
        .limit(1);

      if (byEmail && byEmail.length > 0) {
        const row = byEmail[0];
        // Link auth_user_id if not linked
        if (!row.auth_user_id) {
          await supabase
            .from("business_accounts")
            .update({ auth_user_id: data.user.id, updated_at: new Date().toISOString() })
            .eq("id", row.id);
        }
        return {
          id: row.id,
          authUserId: data.user.id,
          name: row.name,
          businessName: row.business_name,
          mobile: row.mobile,
          email: row.email,
        };
      }

      // Check user metadata if not in business_accounts table yet
      const userMeta = (data.user.user_metadata || {}) as Record<string, unknown>;
      const newBiz: BusinessAccount = {
        name:
          typeof userMeta["name"] === "string"
            ? userMeta["name"]
            : (email.split("@")[0] ?? "Business"),
        businessName:
          typeof userMeta["business_name"] === "string" ? userMeta["business_name"] : "My Business",
        mobile: typeof userMeta["mobile"] === "string" ? userMeta["mobile"] : "",
        email: email,
        authUserId: data.user.id,
      };
      await this.saveBusinessAccount(newBiz, data.user.id);
      return newBiz;
    } catch (e) {
      return { error: String(e) };
    }
  },

  /** Sign out business user */
  async signOutBusiness(): Promise<void> {
    await supabase.auth.signOut();
  },

  /** Sign in / Sign up with Google OAuth */
  async signInWithGoogle(
    role: "business" | "creator" = "business",
    redirectTarget?: string,
  ): Promise<{ error?: string }> {
    try {
      if (typeof window !== "undefined") {
        try {
          sessionStorage.setItem("influencer_oauth_role", role);
          localStorage.setItem("influencer_oauth_role", role);
          localStorage.setItem("influencer_active_role", role);
          document.cookie = `influencer_oauth_role=${encodeURIComponent(role)}; path=/; max-age=3600; SameSite=Lax`;

          if (redirectTarget) {
            sessionStorage.setItem("influencer_oauth_redirect", redirectTarget);
            localStorage.setItem("influencer_oauth_redirect", redirectTarget);
            document.cookie = `influencer_oauth_redirect=${encodeURIComponent(redirectTarget)}; path=/; max-age=3600; SameSite=Lax`;
          } else {
            sessionStorage.removeItem("influencer_oauth_redirect");
            localStorage.removeItem("influencer_oauth_redirect");
            document.cookie = `influencer_oauth_redirect=; path=/; max-age=0; SameSite=Lax`;
          }
        } catch (_) {}
      }

      const origin =
        typeof window !== "undefined" && window.location.origin
          ? window.location.origin
          : "https://www.influencerdhundo.com";

      // Clean static callback URL without query params to avoid Supabase allowlist rejection
      const callbackUrl = `${origin}/auth/callback`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: callbackUrl,
          queryParams: {
            access_type: "offline",
            prompt: "select_account",
          },
        },
      });

      if (error) return { error: error.message };
      return {};
    } catch (e) {
      return { error: String(e) };
    }
  },

  /** Get business profile for current auth user id or email */
  async getBusinessProfileForAuthUser(
    authUserId?: string,
    email?: string,
  ): Promise<BusinessAccount | null> {
    try {
      if (authUserId) {
        const { data } = await supabase
          .from("business_accounts")
          .select("*")
          .eq("auth_user_id", authUserId)
          .limit(1);
        if (data && data.length > 0) {
          const row = data[0];
          return {
            id: row.id,
            authUserId: row.auth_user_id ?? undefined,
            name: row.name,
            businessName: row.business_name,
            mobile: row.mobile,
            email: row.email,
          };
        }
      }
      if (email) {
        const { data } = await supabase
          .from("business_accounts")
          .select("*")
          .ilike("email", email)
          .limit(1);
        if (data && data.length > 0) {
          const row = data[0];
          return {
            id: row.id,
            authUserId: row.auth_user_id ?? undefined,
            name: row.name,
            businessName: row.business_name,
            mobile: row.mobile,
            email: row.email,
          };
        }
      }
      return null;
    } catch {
      return null;
    }
  },

  async findCreatorAccount(query: string): Promise<Creator | null> {
    try {
      const clean = query.trim();
      if (!clean) return null;
      const cleanHandle = clean.startsWith("@") ? clean : `@${clean}`;

      const { data, error } = await supabase
        .from("creators")
        .select("*")
        .or(`id.eq.${clean},instagram.ilike.${clean},instagram.ilike.${cleanHandle}`)
        .limit(1);

      if (!error && data && data.length > 0) {
        return rowToCreator(data[0] as CreatorRow);
      }

      // Check contact phone/email across creators
      const { data: all } = await supabase.from("creators").select("*");
      if (all) {
        const match = (all as CreatorRow[]).find(
          (c) =>
            c.contact?.phone?.includes(clean) ||
            c.contact?.email?.toLowerCase() === clean.toLowerCase() ||
            c.id === clean ||
            c.instagram?.toLowerCase() === clean.toLowerCase() ||
            c.instagram?.toLowerCase() === cleanHandle.toLowerCase(),
        );
        if (match) return rowToCreator(match);
      }
      return null;
    } catch (e) {
      console.warn("Supabase findCreatorAccount error:", e);
      return null;
    }
  },

  // ── Creator Auth ──────────────────────────────────────────────────────────

  /** Sign up a new creator with email + password via Supabase Auth. */
  async signUpCreator(
    email: string,
    password: string,
  ): Promise<{ userId: string; hasSession: boolean } | { error: string }> {
    try {
      const redirectUrl =
        typeof window !== "undefined" ? `${window.location.origin}/creator/register` : undefined;

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        ...(redirectUrl ? { options: { emailRedirectTo: redirectUrl } } : {}),
      });

      if (error) return { error: error.message };
      if (!data.user) return { error: "Sign-up failed. Please try again." };

      return {
        userId: data.user.id,
        hasSession: !!data.session,
      };
    } catch (e) {
      return { error: String(e) };
    }
  },

  /** Sign in an existing creator with email + password. Returns their creator row. */
  async signInCreator(email: string, password: string): Promise<Creator | { error: string }> {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { error: error.message };
      if (!data.user) return { error: "Login failed. Please try again." };

      // Look up the creator row linked to this auth user
      const { data: rows, error: dbErr } = await supabase
        .from("creators")
        .select("*")
        .eq("auth_user_id", data.user.id)
        .limit(1);

      if (dbErr || !rows || rows.length === 0) {
        // Fallback: match by contact email
        const { data: byEmail } = await supabase
          .from("creators")
          .select("*")
          .filter("contact->>email", "ilike", email)
          .limit(1);
        if (byEmail && byEmail.length > 0) return rowToCreator(byEmail[0] as CreatorRow);
        return {
          error: "No creator profile found for this account. Please complete your profile.",
        };
      }
      return rowToCreator(rows[0] as CreatorRow);
    } catch (e) {
      return { error: String(e) };
    }
  },

  /** Sign out the currently logged-in creator. */
  async signOutCreator(): Promise<void> {
    await supabase.auth.signOut();
  },

  /** Send a password reset email via Supabase Auth */
  async resetPasswordForEmail(
    email: string,
    redirectTo?: string,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const redirect =
        redirectTo ||
        (typeof window !== "undefined"
          ? `${window.location.origin}/reset-password`
          : undefined);

      const options: { redirectTo?: string } = {};
      if (redirect) {
        options.redirectTo = redirect;
      }

      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), options);

      if (error) {
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (e) {
      return { success: false, error: String(e) };
    }
  },

  /** Update user password (used during recovery session or authenticated session) */
  async updatePassword(
    newPassword: string,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) {
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (e) {
      return { success: false, error: String(e) };
    }
  },

  /** Get the currently active Supabase Auth session's user id (if any). */
  async getCreatorSession(): Promise<string | null> {
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user?.id) return data.session.user.id;
      const { data: userData } = await supabase.auth.getUser();
      return userData?.user?.id ?? null;
    } catch {
      return null;
    }
  },

  /** Fetch creator profile associated with an auth user id or email */
  async getCreatorProfileForAuthUser(authUserId?: string, email?: string): Promise<Creator | null> {
    try {
      if (authUserId) {
        const { data } = await supabase
          .from("creators")
          .select("*")
          .eq("auth_user_id", authUserId);
        if (data && data.length > 0) {
          // Prioritize active or non-draft profile
          const preferred = data.find((r) => r.status !== "Draft") || data[0];
          return rowToCreator(preferred as CreatorRow);
        }
      }
      if (email) {
        const { data } = await supabase
          .from("creators")
          .select("*")
          .filter("contact->>email", "ilike", email);
        if (data && data.length > 0) {
          // Prioritize active or non-draft profile
          const preferred = data.find((r) => r.status !== "Draft") || data[0];
          return rowToCreator(preferred as CreatorRow);
        }
      }
      // If authUserId was provided but no row matched auth_user_id, look up user email from session
      if (authUserId && !email) {
        const { data: sessionData } = await supabase.auth.getSession();
        const sessionEmail = sessionData?.session?.user?.email;
        if (sessionEmail) {
          const { data } = await supabase
            .from("creators")
            .select("*")
            .filter("contact->>email", "ilike", sessionEmail);
          if (data && data.length > 0) {
            const preferred = data.find((r) => r.status !== "Draft") || data[0];
            // Auto-heal: Link the auth_user_id so subsequent lookups are instant
            if (!preferred.auth_user_id) {
              await supabase
                .from("creators")
                .update({ auth_user_id: authUserId })
                .eq("id", preferred.id);
            }
            return rowToCreator(preferred as CreatorRow);
          }
        }
      }
      return null;
    } catch {
      return null;
    }
  },

  /** Check if a creator profile already exists with the given Instagram handle, phone, or email */
  async findExistingCreatorBySocialOrContact(params: {
    instagram?: string | undefined;
    phone?: string | undefined;
    email?: string | undefined;
    excludeCreatorId?: string | undefined;
  }): Promise<{ exists: boolean; matchedField?: "instagram" | "phone" | "email"; creator?: Creator }> {
    try {
      const { instagram, phone, email, excludeCreatorId } = params;

      // 1. Check Instagram handle (clean normalized handle)
      if (instagram && instagram.trim()) {
        const cleanHandle = instagram.trim().toLowerCase().replace(/^@+/, "");
        if (cleanHandle) {
          const { data: rows } = await supabase
            .from("creators")
            .select("*")
            .or(`instagram.ilike.@${cleanHandle},instagram.ilike.${cleanHandle}`)
            .limit(5);

          if (rows && rows.length > 0) {
            const match = rows.find((r) => !excludeCreatorId || r.id !== excludeCreatorId);
            if (match) {
              return { exists: true, matchedField: "instagram", creator: rowToCreator(match as CreatorRow) };
            }
          }
        }
      }

      // 2. Check phone / mobile number (10 digits)
      if (phone && phone.trim()) {
        const cleanPhone = phone.replace(/\D/g, "").slice(-10);
        if (cleanPhone.length === 10) {
          const { data: rows } = await supabase
            .from("creators")
            .select("*")
            .or(`contact->>phone.ilike.%${cleanPhone}%,contact->>whatsapp.ilike.%${cleanPhone}%`)
            .limit(5);

          if (rows && rows.length > 0) {
            const match = rows.find((r) => !excludeCreatorId || r.id !== excludeCreatorId);
            if (match) {
              return { exists: true, matchedField: "phone", creator: rowToCreator(match as CreatorRow) };
            }
          }
        }
      }

      // 3. Check email
      if (email && email.trim() && email.includes("@")) {
        const cleanEmail = email.trim().toLowerCase();
        const { data: rows } = await supabase
          .from("creators")
          .select("*")
          .filter("contact->>email", "ilike", cleanEmail)
          .limit(5);

        if (rows && rows.length > 0) {
          const match = rows.find((r) => !excludeCreatorId || r.id !== excludeCreatorId);
          if (match) {
            return { exists: true, matchedField: "email", creator: rowToCreator(match as CreatorRow) };
          }
        }
      }

      return { exists: false };
    } catch (e) {
      console.warn("findExistingCreatorBySocialOrContact error:", e);
      return { exists: false };
    }
  },

  /** Save a creator profile linked to a Supabase Auth user id. Returns success status and error message if any. */
  async upsertCreatorWithAuth(
    creator: Creator,
    authUserId?: string | null,
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const row = creatorToRow(creator, authUserId || undefined);
      const { error } = await supabase.from("creators").upsert(row);

      if (error) {
        console.warn("Supabase upsertCreatorWithAuth error:", error.message);
        // If foreign key constraint fails on auth_user_id, retry without auth_user_id so profile is preserved
        if (error.message.includes("auth_user_id") || error.code === "23503") {
          console.warn("Retrying creator upsert without auth_user_id FK...");
          const fallbackRow = { ...row, auth_user_id: null };
          const { error: fbErr } = await supabase.from("creators").upsert(fallbackRow);
          if (fbErr) {
            return { success: false, error: fbErr.message };
          }
          return { success: true };
        }
        return { success: false, error: error.message };
      }
      return { success: true };
    } catch (e) {
      console.warn("Supabase upsertCreatorWithAuth exception:", e);
      return { success: false, error: String(e) };
    }
  },

  // ── Referral System ───────────────────────────────────────────────────────

  /** Save a referral code to a creator row */
  async setReferralCode(creatorId: string, referralCode: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("creators")
        .update({ referral_code: referralCode, updated_at: new Date().toISOString() })
        .eq("id", creatorId);
      return !error;
    } catch {
      return false;
    }
  },

  /** Find a creator by their referral code */
  async findCreatorByReferralCode(code: string): Promise<Creator | null> {
    try {
      const { data, error } = await supabase
        .from("creators")
        .select("*")
        .eq("referral_code", code.trim().toUpperCase())
        .limit(1);
      if (error || !data || data.length === 0) return null;
      return rowToCreator(data[0] as CreatorRow);
    } catch {
      return null;
    }
  },

  /** Alias for findCreatorByReferralCode */
  async lookupReferralCode(code: string): Promise<Creator | null> {
    return this.findCreatorByReferralCode(code);
  },

  /** Save the referredBy creator id to a creator row */
  async setReferredBy(creatorId: string, referrerId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("creators")
        .update({ referred_by: referrerId, updated_at: new Date().toISOString() })
        .eq("id", creatorId);
      return !error;
    } catch {
      return false;
    }
  },

  /** Update the subscription_expires_at and referral_bonus_days on a creator row and their active subscription */
  async updateSubscriptionExpiry(
    creatorId: string,
    expiresAt: Date,
    bonusDays: number,
  ): Promise<boolean> {
    try {
      // 1. Update creators table overall expiration and bonus days
      const { error: cErr } = await supabase
        .from("creators")
        .update({
          subscription_expires_at: expiresAt.toISOString(),
          referral_bonus_days: bonusDays,
          updated_at: new Date().toISOString(),
        })
        .eq("id", creatorId);

      // 2. Only update active non-trial subscriptions (trials remain strictly 3 days)
      await supabase
        .from("subscriptions")
        .update({ expires_at: expiresAt.toISOString() })
        .eq("creator_id", creatorId)
        .eq("status", "active")
        .neq("plan_id", "trial-3d");

      return !cErr;
    } catch {
      return false;
    }
  },

  /** Fetch all referral events for a creator (as the referrer) */
  async fetchReferralEvents(referrerId: string): Promise<ReferralEvent[]> {
    try {
      const { data, error } = await supabase
        .from("referral_events")
        .select("*")
        .eq("referrer_id", referrerId)
        .order("created_at", { ascending: false });
      if (error || !data) return [];
      return data.map((row) => ({
        id: row.id as string,
        referrerId: row.referrer_id as string,
        referredCreatorId: row.referred_creator_id as string,
        referredSubId: row.referred_sub_id as string | undefined,
        daysDelta: Number(row.days_delta),
        cashDelta: Number((row as any).cash_delta ?? 0),
        eventType: row.event_type as "earned" | "reversed" | "cash_earned" | "cash_reversed",
        note: row.note as string,
        createdAt: row.created_at as string,
      }));
    } catch {
      return [];
    }
  },

  /** Record a referral event (earned or reversed or cash) */
  async addReferralEvent(event: Omit<ReferralEvent, "id" | "createdAt">): Promise<string | null> {
    try {
      const { data, error } = await supabase
        .from("referral_events")
        .insert({
          referrer_id: event.referrerId,
          referred_creator_id: event.referredCreatorId,
          referred_sub_id: event.referredSubId ?? null,
          days_delta: event.daysDelta,
          cash_delta: event.cashDelta ?? 0,
          event_type: event.eventType,
          note: event.note,
        })
        .select("id")
        .single();
      if (error || !data) {
        if (error) console.warn("Supabase addReferralEvent error:", error.message);
        return null;
      }
      return (data as { id: string }).id;
    } catch (e) {
      console.warn("Supabase addReferralEvent exception:", e);
      return null;
    }
  },

  /** Mark a subscription as having its referral reversed (for refund scenarios) */
  async reverseReferralForSub(
    referrerId: string,
    referredCreatorId: string,
    referredSubId: string,
    referredCreatorName: string,
  ): Promise<boolean> {
    try {
      // 1. Record the reversal event (-7 days)
      await this.addReferralEvent({
        referrerId,
        referredCreatorId,
        referredSubId,
        daysDelta: -7,
        eventType: "reversed",
        note: `${referredCreatorName}'s subscription was refunded (-7 Days)`,
      });

      // 2. Fetch current referral_bonus_days and subscription_expires_at for referrer
      const { data: referrerRow } = await supabase
        .from("creators")
        .select("referral_bonus_days, subscription_expires_at")
        .eq("id", referrerId)
        .single();

      if (!referrerRow) return false;

      const currentBonus = Number((referrerRow as { referral_bonus_days: number }).referral_bonus_days ?? 0);
      const newBonus = Math.max(0, currentBonus - 7);

      const currentExpiry = (referrerRow as { subscription_expires_at: string | null }).subscription_expires_at;
      const newExpiry = currentExpiry
        ? new Date(new Date(currentExpiry).getTime() - 7 * 24 * 60 * 60 * 1000)
        : null;

      if (newExpiry) {
        await this.updateSubscriptionExpiry(referrerId, newExpiry, newBonus);
      } else {
        // Just update bonus days
        await supabase
          .from("creators")
          .update({ referral_bonus_days: newBonus, updated_at: new Date().toISOString() })
          .eq("id", referrerId);
      }

      return true;
    } catch {
      return false;
    }
  },

  /** Check if a creator has ever used free trial (by checking trial_started_at and subscriptions table) */
  async checkCreatorHasUsedTrial(creatorId: string): Promise<boolean> {
    try {
      // 1. Check creators table
      const { data: creator } = await supabase
        .from("creators")
        .select("trial_started_at")
        .eq("id", creatorId)
        .maybeSingle();
      if (creator && (creator as { trial_started_at?: string | null }).trial_started_at) {
        return true;
      }

      // 2. Check subscriptions table
      const { data: subs } = await supabase
        .from("subscriptions")
        .select("id")
        .eq("creator_id", creatorId)
        .or("is_trial.eq.true,plan_id.eq.trial-3d")
        .limit(1);
      if (subs && subs.length > 0) {
        return true;
      }

      return false;
    } catch {
      return false;
    }
  },

  // ── Admin Auth ─────────────────────────────────────────────────────────────

  /** Register a new admin account (email + password). Inserts a row into admin_accounts. */
  async signUpAdmin(
    email: string,
    password: string,
    name: string,
  ): Promise<{ success: true; adminId: string } | { error: string }> {
    try {
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) return { error: error.message };
      if (!data.user) return { error: "Sign up failed. Please try again." };

      const { data: inserted, error: dbErr } = await supabase
        .from("admin_accounts")
        .insert({ auth_user_id: data.user.id, email, name })
        .select("id")
        .single();

      if (dbErr || !inserted) {
        // Clean up: sign user out since profile insert failed
        await supabase.auth.signOut();
        return {
          error:
            dbErr?.message ??
            "Failed to create admin profile. This email may already be registered.",
        };
      }

      return { success: true, adminId: (inserted as { id: string }).id };
    } catch (e) {
      return { error: String(e) };
    }
  },

  /** Sign in an existing admin with email + password. Returns their admin profile row. */
  async signInAdmin(
    email: string,
    password: string,
  ): Promise<{ id: string; email: string; name: string } | { error: string }> {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) return { error: error.message };
      if (!data.user) return { error: "Login failed. Please try again." };

      const { data: rows, error: dbErr } = await supabase
        .from("admin_accounts")
        .select("id, email, name")
        .eq("auth_user_id", data.user.id)
        .limit(1);

      if (dbErr || !rows || rows.length === 0) {
        await supabase.auth.signOut();
        return {
          error: "No admin profile found for this account.",
        };
      }
      const row = rows[0] as { id: string; email: string; name: string };
      return { id: row.id, email: row.email, name: row.name };
    } catch (e) {
      return { error: String(e) };
    }
  },

  /** Sign out the currently logged-in admin. */
  async signOutAdmin(): Promise<void> {
    await supabase.auth.signOut();
  },

  /** Return the admin profile for the currently active Supabase session, or null. */
  async getAdminSession(): Promise<{
    id: string;
    email: string;
    name: string;
  } | null> {
    try {
      const { data } = await supabase.auth.getSession();
      const uid = data.session?.user?.id;
      if (!uid) return null;

      const { data: rows } = await supabase
        .from("admin_accounts")
        .select("id, email, name")
        .eq("auth_user_id", uid)
        .limit(1);

      if (!rows || rows.length === 0) return null;
      const row = rows[0] as { id: string; email: string; name: string };
      return { id: row.id, email: row.email, name: row.name };
    } catch {
      return null;
    }
  },

  /** Start free trial for a creator — sets trial_started_at and subscription_expires_at */
  async startFreeTrial(creatorId: string): Promise<boolean> {
    try {
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
      const { error } = await supabase
        .from("creators")
        .update({
          trial_started_at: now.toISOString(),
          subscription_expires_at: expiresAt.toISOString(),
          status: "Active",
          updated_at: now.toISOString(),
        })
        .eq("id", creatorId);
      return !error;
    } catch {
      return false;
    }
  },

  // ── Discount & Promo Codes ─────────────────────────────────────────────────

  /** Fetch all discount codes (for Admin Dashboard) */
  async fetchDiscountCodes(): Promise<DiscountCode[]> {
    try {
      const { data, error } = await supabase
        .from("discount_codes")
        .select("*")
        .order("created_at", { ascending: false });

      if (error || !data) return [];
      return data.map((row: any) => ({
        id: row.id,
        code: row.code,
        discountPercent: Number(row.discount_percent) || 0,
        discountType: (row.discount_type as "percentage" | "flat") || "percentage",
        discountValue: Number(row.discount_value) || 0,
        validityDays: Number(row.validity_days) || 1,
        validFrom: row.valid_from,
        validUntil: row.valid_until,
        isActive: Boolean(row.is_active),
        usageCount: Number(row.usage_count) || 0,
        maxUses: row.max_uses != null ? Number(row.max_uses) : undefined,
        notes: row.notes || "",
        targetEmail: row.target_email || undefined,
        targetPhone: row.target_phone || undefined,
        applicablePlans: Array.isArray(row.applicable_plans)
          ? row.applicable_plans
          : row.applicable_plans
          ? [row.applicable_plans]
          : undefined,
        createdAt: row.created_at,
      }));
    } catch {
      return [];
    }
  },

  /** Create a new discount code */
  async createDiscountCode(input: {
    code: string;
    discountPercent: number;
    discountType?: "percentage" | "flat" | undefined;
    discountValue?: number | undefined;
    validityDays?: number | undefined;
    validFrom?: string | undefined; // ISO string or YYYY-MM-DD
    validUntil?: string | undefined; // ISO string or YYYY-MM-DD
    isActive?: boolean | undefined;
    maxUses?: number | undefined;
    notes?: string | undefined;
    targetEmail?: string | undefined;
    targetPhone?: string | undefined;
    applicablePlans?: string[] | undefined;
  }): Promise<{ success: boolean; error?: string; code?: DiscountCode }> {
    try {
      const cleanCode = input.code.trim().toUpperCase().replace(/\s+/g, "");
      if (!cleanCode) return { success: false, error: "Code name cannot be empty." };

      let fromDate: Date;
      if (input.validFrom) {
        fromDate = input.validFrom.includes("T")
          ? new Date(input.validFrom)
          : new Date(`${input.validFrom}T00:00:00`);
      } else {
        fromDate = new Date();
      }

      let untilDate: Date;
      if (input.validUntil) {
        untilDate = input.validUntil.includes("T")
          ? new Date(input.validUntil)
          : new Date(`${input.validUntil}T23:59:59.999`);
      } else {
        const days = Math.max(1, input.validityDays || 7);
        untilDate = new Date(fromDate.getTime() + days * 24 * 60 * 60 * 1000);
      }

      // Calculate validity in days
      const calculatedDays = Math.max(
        1,
        Math.ceil((untilDate.getTime() - fromDate.getTime()) / (24 * 60 * 60 * 1000)),
      );

      const discountType = input.discountType || "percentage";
      const discountPercent = input.discountPercent;
      const discountValue = input.discountValue ?? discountPercent;
      const targetEmail = input.targetEmail ? input.targetEmail.trim().toLowerCase() : null;
      const targetPhone = input.targetPhone ? input.targetPhone.trim() : null;
      const applicablePlans =
        input.applicablePlans && input.applicablePlans.length > 0
          ? input.applicablePlans
          : null;

      const { data, error } = await supabase
        .from("discount_codes")
        .insert({
          code: cleanCode,
          discount_percent: discountPercent,
          discount_type: discountType,
          discount_value: discountValue,
          validity_days: calculatedDays,
          valid_from: fromDate.toISOString(),
          valid_until: untilDate.toISOString(),
          is_active: input.isActive ?? true,
          usage_count: 0,
          max_uses: input.maxUses || null,
          notes: input.notes || "",
          target_email: targetEmail,
          target_phone: targetPhone,
          applicable_plans: applicablePlans,
        })
        .select("*")
        .single();

      if (error || !data) {
        return { success: false, error: error?.message || "Failed to create discount code." };
      }

      return {
        success: true,
        code: {
          id: data.id,
          code: data.code,
          discountPercent: Number(data.discount_percent),
          discountType: data.discount_type,
          discountValue: Number(data.discount_value),
          validityDays: Number(data.validity_days),
          validFrom: data.valid_from,
          validUntil: data.valid_until,
          isActive: Boolean(data.is_active),
          usageCount: Number(data.usage_count),
          maxUses: data.max_uses != null ? Number(data.max_uses) : undefined,
          notes: data.notes || "",
          targetEmail: data.target_email || undefined,
          targetPhone: data.target_phone || undefined,
          applicablePlans: Array.isArray(data.applicable_plans)
            ? data.applicable_plans
            : data.applicable_plans
            ? [data.applicable_plans]
            : undefined,
          createdAt: data.created_at,
        },
      };
    } catch (e: any) {
      return { success: false, error: e?.message || String(e) };
    }
  },

  /** Update an existing discount code */
  async updateDiscountCode(
    id: string,
    updates: {
      code?: string | undefined;
      discountPercent?: number | undefined;
      discountType?: "percentage" | "flat" | undefined;
      discountValue?: number | undefined;
      validityDays?: number | undefined;
      validFrom?: string | undefined;
      validUntil?: string | undefined;
      isActive?: boolean | undefined;
      maxUses?: number | null | undefined;
      notes?: string | undefined;
      targetEmail?: string | null | undefined;
      targetPhone?: string | null | undefined;
      applicablePlans?: string[] | null | undefined;
    },
  ): Promise<{ success: boolean; error?: string; code?: DiscountCode }> {
    try {
      const payload: any = {
        updated_at: new Date().toISOString(),
      };

      if (updates.code !== undefined) {
        const cleanCode = updates.code.trim().toUpperCase().replace(/\s+/g, "");
        if (!cleanCode) return { success: false, error: "Code name cannot be empty." };
        payload.code = cleanCode;
      }

      if (updates.discountPercent !== undefined) {
        payload.discount_percent = updates.discountPercent;
        payload.discount_value = updates.discountValue ?? updates.discountPercent;
      }

      if (updates.discountType !== undefined) {
        payload.discount_type = updates.discountType;
      }

      if (updates.validFrom !== undefined || updates.validUntil !== undefined) {
        // Fetch current row to get existing dates if only one is updated
        let fromDate: Date | null = null;
        let untilDate: Date | null = null;

        if (updates.validFrom) {
          fromDate = updates.validFrom.includes("T")
            ? new Date(updates.validFrom)
            : new Date(`${updates.validFrom}T00:00:00`);
          payload.valid_from = fromDate.toISOString();
        }

        if (updates.validUntil) {
          untilDate = updates.validUntil.includes("T")
            ? new Date(updates.validUntil)
            : new Date(`${updates.validUntil}T23:59:59.999`);
          payload.valid_until = untilDate.toISOString();
        }

        if (fromDate && untilDate) {
          payload.validity_days = Math.max(
            1,
            Math.ceil((untilDate.getTime() - fromDate.getTime()) / (24 * 60 * 60 * 1000)),
          );
        } else if (updates.validityDays !== undefined) {
          payload.validity_days = updates.validityDays;
        }
      } else if (updates.validityDays !== undefined) {
        payload.validity_days = updates.validityDays;
      }

      if (updates.isActive !== undefined) payload.is_active = updates.isActive;
      if (updates.maxUses !== undefined) payload.max_uses = updates.maxUses;
      if (updates.notes !== undefined) payload.notes = updates.notes;
      if (updates.targetEmail !== undefined) {
        payload.target_email = updates.targetEmail ? updates.targetEmail.trim().toLowerCase() : null;
      }
      if (updates.targetPhone !== undefined) {
        payload.target_phone = updates.targetPhone ? updates.targetPhone.trim() : null;
      }
      if (updates.applicablePlans !== undefined) {
        payload.applicable_plans = updates.applicablePlans && updates.applicablePlans.length > 0 ? updates.applicablePlans : null;
      }

      const { data, error } = await supabase
        .from("discount_codes")
        .update(payload)
        .eq("id", id)
        .select("*")
        .single();

      if (error || !data) {
        return { success: false, error: error?.message || "Failed to update discount code." };
      }

      return {
        success: true,
        code: {
          id: data.id,
          code: data.code,
          discountPercent: Number(data.discount_percent),
          discountType: data.discount_type,
          discountValue: Number(data.discount_value),
          validityDays: Number(data.validity_days),
          validFrom: data.valid_from,
          validUntil: data.valid_until,
          isActive: Boolean(data.is_active),
          usageCount: Number(data.usage_count),
          maxUses: data.max_uses != null ? Number(data.max_uses) : undefined,
          notes: data.notes || "",
          targetEmail: data.target_email || undefined,
          targetPhone: data.target_phone || undefined,
          applicablePlans: Array.isArray(data.applicable_plans)
            ? data.applicable_plans
            : data.applicable_plans
            ? [data.applicable_plans]
            : undefined,
          createdAt: data.created_at,
        },
      };
    } catch (e: any) {
      return { success: false, error: e?.message || String(e) };
    }
  },

  /** Toggle active status of a discount code */
  async toggleDiscountCodeActive(id: string, isActive: boolean): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("discount_codes")
        .update({ is_active: isActive, updated_at: new Date().toISOString() })
        .eq("id", id);
      return !error;
    } catch {
      return false;
    }
  },

  /** Delete a discount code */
  async deleteDiscountCode(id: string): Promise<boolean> {
    try {
      const { error } = await supabase.from("discount_codes").delete().eq("id", id);
      return !error;
    } catch {
      return false;
    }
  },

  /** Validate a discount code for checkout (returns code details or error) */
  async validateDiscountCode(
    codeStr: string,
    userContext?: {
      email?: string | undefined;
      phone?: string | undefined;
      planId?: string | undefined;
      creatorId?: string | undefined;
      skipPlanCheck?: boolean | undefined;
    },
  ): Promise<
    | { valid: true; discountCode: DiscountCode }
    | { valid: false; error: string }
  > {
    try {
      const cleanCode = codeStr.trim().toUpperCase();
      const { data, error } = await supabase
        .from("discount_codes")
        .select("*")
        .eq("code", cleanCode)
        .limit(1);

      if (error || !data || data.length === 0) {
        return { valid: false, error: "Invalid coupon code." };
      }

      const row = data[0];
      const now = new Date().getTime();
      const validUntil = new Date(row.valid_until).getTime();
      const validFrom = new Date(row.valid_from).getTime();

      // 1. One-time redemption check per creator
      if (userContext?.creatorId) {
        const { data: pastSubs } = await supabase
          .from("subscriptions")
          .select("id")
          .eq("creator_id", userContext.creatorId)
          .ilike("referral_code_used", cleanCode)
          .limit(1);

        if (pastSubs && pastSubs.length > 0) {
          return {
            valid: false,
            error: "You have already redeemed this promo code previously. Each discount code can only be used once per creator.",
          };
        }
      }

      if (!row.is_active) {
        return { valid: false, error: "This coupon code is currently inactive." };
      }

      if (now < validFrom) {
        const formattedDate = new Date(row.valid_from).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
        return {
          valid: false,
          error: `This coupon code is scheduled and will automatically become active on ${formattedDate}.`,
        };
      }

      if (now > validUntil) {
        const formattedDate = new Date(row.valid_until).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
        return {
          valid: false,
          error: `This coupon code has ended (validity period ended on ${formattedDate}).`,
        };
      }

      if (row.max_uses != null && Number(row.usage_count) >= Number(row.max_uses)) {
        return { valid: false, error: "This coupon code has reached its maximum redemption limit." };
      }

      // Check plan applicability restriction (can be skipped when auto-detecting the plan)
      const applicablePlans: string[] = Array.isArray(row.applicable_plans)
        ? row.applicable_plans
        : row.applicable_plans
        ? [row.applicable_plans]
        : [];

      if (!userContext?.skipPlanCheck && applicablePlans.length > 0 && !applicablePlans.includes("all")) {
        if (userContext?.planId && !applicablePlans.includes(userContext.planId)) {
          const planNames = applicablePlans
            .map((p) =>
              p === "1m"
                ? "1 Month"
                : p === "3m"
                ? "3 Months"
                : p === "6m"
                ? "6 Months"
                : p === "1y"
                ? "1 Year"
                : p,
            )
            .join(", ");
          return {
            valid: false,
            error: `This coupon code is only valid for the following plan(s): ${planNames}.`,
          };
        }
      }

      // Check if code is restricted to a specific email address
      if (row.target_email && row.target_email.trim()) {
        const requiredEmail = row.target_email.trim().toLowerCase();
        const userEmail = userContext?.email ? userContext.email.trim().toLowerCase() : "";
        if (!userEmail || userEmail !== requiredEmail) {
          return {
            valid: false,
            error: "This exclusive promo code is not valid for your account.",
          };
        }
      }

      // Check if code is restricted to a specific mobile number
      if (row.target_phone && row.target_phone.trim()) {
        const requiredPhoneDigits = row.target_phone.replace(/\D/g, "").slice(-10);
        const userPhoneDigits = userContext?.phone ? userContext.phone.replace(/\D/g, "").slice(-10) : "";
        if (!userPhoneDigits || userPhoneDigits !== requiredPhoneDigits) {
          return {
            valid: false,
            error: "This exclusive promo code is not valid for your account.",
          };
        }
      }

      return {
        valid: true,
        discountCode: {
          id: row.id,
          code: row.code,
          discountPercent: Number(row.discount_percent),
          discountType: row.discount_type || "percentage",
          discountValue: Number(row.discount_value),
          validityDays: Number(row.validity_days),
          validFrom: row.valid_from,
          validUntil: row.valid_until,
          isActive: Boolean(row.is_active),
          usageCount: Number(row.usage_count),
          maxUses: row.max_uses != null ? Number(row.max_uses) : undefined,
          notes: row.notes || "",
          targetEmail: row.target_email || undefined,
          targetPhone: row.target_phone || undefined,
          applicablePlans: applicablePlans.length > 0 ? applicablePlans : undefined,
          createdAt: row.created_at,
        },
      };
    } catch (e: any) {
      return { valid: false, error: "Failed to validate coupon code." };
    }
  },

  /** Increment usage count after a successful redemption */
  async incrementDiscountCodeUsage(codeStr: string): Promise<boolean> {
    try {
      const cleanCode = codeStr.trim().toUpperCase();
      const { data } = await supabase
        .from("discount_codes")
        .select("id, usage_count")
        .eq("code", cleanCode)
        .maybeSingle();

      if (data) {
        const nextCount = Number(data.usage_count || 0) + 1;
        await supabase
          .from("discount_codes")
          .update({ usage_count: nextCount, updated_at: new Date().toISOString() })
          .eq("id", data.id);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  },

  /** Fetch raw website visits within a time range (or all) */
  async fetchWebsiteVisits(
    range: "today" | "7d" | "30d" | "all" = "7d",
    limit = 500,
  ): Promise<WebsiteVisit[]> {
    try {
      let query = supabase
        .from("website_visits")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);

      if (range !== "all") {
        const now = new Date();
        if (range === "today") {
          now.setHours(0, 0, 0, 0);
          query = query.gte("created_at", now.toISOString());
        } else if (range === "7d") {
          const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          query = query.gte("created_at", sevenDaysAgo.toISOString());
        } else if (range === "30d") {
          const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          query = query.gte("created_at", thirtyDaysAgo.toISOString());
        }
      }

      const { data, error } = await query;
      if (error || !data) return [];

      return data.map((row: any) => ({
        id: row.id,
        sessionId: row.session_id,
        path: row.path,
        fullUrl: row.full_url || undefined,
        referrer: row.referrer || undefined,
        referrerSource: row.referrer_source || "Direct",
        city: row.city || "Unknown City",
        region: row.region || "Unknown Region",
        country: row.country || "India",
        countryCode: row.country_code || "IN",
        ipMasked: row.ip_masked || undefined,
        deviceType: (row.device_type as "Mobile" | "Desktop" | "Tablet") || "Desktop",
        browser: row.browser || "Other",
        os: row.os || "Other",
        screenResolution: row.screen_resolution || undefined,
        creatorId: row.creator_id || undefined,
        creatorName: row.creator_name || undefined,
        createdAt: row.created_at,
      }));
    } catch (e) {
      console.warn("Supabase fetchWebsiteVisits error:", e);
      return [];
    }
  },

  /** Fetch aggregated visitor places across all time or a selected range (permanent & fast) */
  async fetchVisitorPlaces(
    range: "today" | "7d" | "30d" | "all" = "all",
  ): Promise<VisitorPlaceSummary[]> {
    try {
      const { data, error } = await supabase.rpc("get_visitor_places_summary", {
        time_range: range,
      });

      if (!error && Array.isArray(data) && data.length > 0) {
        return data.map((row: any) => ({
          city: row.city || "Unknown City",
          region: row.region || "Unknown Region",
          country: row.country || "India",
          countryCode: row.country_code || "IN",
          totalVisits: Number(row.total_visits || 0),
          uniqueVisitors: Number(row.unique_visitors || 0),
          firstSeen: row.first_seen,
          lastSeen: row.last_seen,
        }));
      }

      // Fallback: aggregate from raw records if RPC not yet loaded
      let query = supabase
        .from("website_visits")
        .select("city, region, country, country_code, session_id, created_at");

      if (range !== "all") {
        const now = new Date();
        if (range === "today") {
          now.setHours(0, 0, 0, 0);
          query = query.gte("created_at", now.toISOString());
        } else if (range === "7d") {
          const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          query = query.gte("created_at", sevenDaysAgo.toISOString());
        } else if (range === "30d") {
          const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          query = query.gte("created_at", thirtyDaysAgo.toISOString());
        }
      }

      const { data: rawVisits, error: rawErr } = await query.limit(5000);
      if (rawErr || !rawVisits) return [];

      const map = new Map<string, {
        city: string;
        region: string;
        country: string;
        countryCode: string;
        totalVisits: number;
        sessions: Set<string>;
        firstSeen: string;
        lastSeen: string;
      }>();

      rawVisits.forEach((r: any) => {
        const city = r.city || "Unknown City";
        const region = r.region || "Unknown Region";
        const key = `${city}___${region}`;
        const item = map.get(key) || {
          city,
          region,
          country: r.country || "India",
          countryCode: r.country_code || "IN",
          totalVisits: 0,
          sessions: new Set<string>(),
          firstSeen: r.created_at,
          lastSeen: r.created_at,
        };
        item.totalVisits += 1;
        if (r.session_id) item.sessions.add(r.session_id);
        if (new Date(r.created_at).getTime() < new Date(item.firstSeen).getTime()) item.firstSeen = r.created_at;
        if (new Date(r.created_at).getTime() > new Date(item.lastSeen).getTime()) item.lastSeen = r.created_at;
        map.set(key, item);
      });

      return Array.from(map.values())
        .map((item) => ({
          city: item.city,
          region: item.region,
          country: item.country,
          countryCode: item.countryCode,
          totalVisits: item.totalVisits,
          uniqueVisitors: item.sessions.size,
          firstSeen: item.firstSeen,
          lastSeen: item.lastSeen,
        }))
        .sort((a, b) => b.totalVisits - a.totalVisits);
    } catch (e) {
      console.warn("fetchVisitorPlaces error:", e);
      return [];
    }
  },

  /** Update creator's Special Monetized Referral Program */
  async updateSpecialReferralProgram(
    creatorId: string,
    program: SpecialReferralProgram,
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from("creators")
        .update({ special_referral_program: program, updated_at: new Date().toISOString() })
        .eq("id", creatorId);

      if (error) {
        console.warn("Supabase updateSpecialReferralProgram error:", error.message);
      }
      // Always cache in localStorage as reliable fallback
      try {
        localStorage.setItem(`dhundo_special_prog_${creatorId}`, JSON.stringify(program));
      } catch {}
      return true;
    } catch {
      try {
        localStorage.setItem(`dhundo_special_prog_${creatorId}`, JSON.stringify(program));
        return true;
      } catch {
        return false;
      }
    }
  },

  /** Safely fetch fresh referrer record from Supabase and credit cash commission to their wallet */
  async creditReferralCash(
    referrerId: string,
    cashAmount: number,
  ): Promise<SpecialReferralProgram | null> {
    try {
      const { data, error } = await supabase
        .from("creators")
        .select("special_referral_program")
        .eq("id", referrerId)
        .single();

      if (error || !data) {
        if (error) console.warn("Supabase creditReferralCash fetch error:", error.message);
        return null;
      }

      const currentProg = (data.special_referral_program as SpecialReferralProgram) || {};
      const updatedProg: SpecialReferralProgram = {
        ...currentProg,
        walletBalance: (currentProg.walletBalance || 0) + cashAmount,
        totalEarned: (currentProg.totalEarned || 0) + cashAmount,
      };

      const { error: updateErr } = await supabase
        .from("creators")
        .update({ special_referral_program: updatedProg, updated_at: new Date().toISOString() })
        .eq("id", referrerId);

      if (updateErr) {
        console.warn("Supabase creditReferralCash update error:", updateErr.message);
        return null;
      }

      try {
        localStorage.setItem(`dhundo_special_prog_${referrerId}`, JSON.stringify(updatedProg));
      } catch {}

      return updatedProg;
    } catch (e) {
      console.warn("Supabase creditReferralCash exception:", e);
      return null;
    }
  },

  /** Fetch referral withdrawal requests (optionally scoped to a specific creator) */
  async fetchWithdrawalRequests(creatorId?: string): Promise<ReferralWithdrawalRequest[]> {
    try {
      let query = supabase
        .from("referral_withdrawal_requests")
        .select("*")
        .order("requested_at", { ascending: false });

      if (creatorId) {
        query = query.eq("creator_id", creatorId);
      }

      const { data, error } = await query;

      if (!error && Array.isArray(data) && data.length > 0) {
        return data.map((row: any) => ({
          id: row.id,
          creatorId: row.creator_id,
          creatorName: row.creator_name,
          creatorEmail: row.creator_email || undefined,
          amount: Number(row.amount),
          status: row.status,
          payoutDetails: row.payout_details,
          requestedAt: row.requested_at,
          processedAt: row.processed_at || undefined,
          utrNumber: row.utr_number || undefined,
          transactionReference: row.utr_number || undefined,
          adminNote: row.admin_note || undefined,
          adminNotes: row.admin_note || undefined,
        }));
      }
    } catch {}

    // Fallback: localStorage
    try {
      const local = localStorage.getItem("dhundo_withdrawal_requests");
      if (local) {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed)) {
          return creatorId ? parsed.filter((r: any) => r.creatorId === creatorId) : parsed;
        }
      }
    } catch {}
    return [];
  },

  /** Submit a new referral withdrawal request */
  async submitWithdrawalRequest(
    req: Omit<ReferralWithdrawalRequest, "id" | "status" | "requestedAt">,
  ): Promise<ReferralWithdrawalRequest> {
    const newRequest: ReferralWithdrawalRequest = {
      ...req,
      id: `wdr-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      status: "pending",
      requestedAt: new Date().toISOString(),
    };

    try {
      const { error } = await supabase
        .from("referral_withdrawal_requests")
        .insert({
          id: newRequest.id,
          creator_id: newRequest.creatorId,
          creator_name: newRequest.creatorName,
          creator_email: newRequest.creatorEmail || null,
          amount: newRequest.amount,
          status: newRequest.status,
          payout_details: newRequest.payoutDetails,
          requested_at: newRequest.requestedAt,
        });
      if (error) {
        console.warn("submitWithdrawalRequest DB error:", error.message);
      }
    } catch {}

    // Fallback sync to localStorage
    try {
      const existing = await this.fetchWithdrawalRequests();
      const updated = [newRequest, ...existing.filter((r) => r.id !== newRequest.id)];
      localStorage.setItem("dhundo_withdrawal_requests", JSON.stringify(updated));
    } catch {}

    return newRequest;
  },

  /** Update status, UTR, or admin note of a withdrawal request */
  async updateWithdrawalRequest(
    id: string,
    updates: Partial<ReferralWithdrawalRequest>,
  ): Promise<boolean> {
    try {
      const payload: Record<string, unknown> = {};
      if (updates.status !== undefined) payload["status"] = updates.status;
      if (updates.processedAt !== undefined) payload["processed_at"] = updates.processedAt;
      const utr = updates.utrNumber || updates.transactionReference;
      if (utr !== undefined) payload["utr_number"] = utr;
      const note = updates.adminNote || updates.adminNotes;
      if (note !== undefined) payload["admin_note"] = note;

      const { error } = await supabase
        .from("referral_withdrawal_requests")
        .update(payload)
        .eq("id", id);
      if (error) {
        console.warn("updateWithdrawalRequest DB error:", error.message);
      }
    } catch {}

    // Fallback sync to localStorage
    try {
      const existing = await this.fetchWithdrawalRequests();
      const updated = existing.map((r) => (r.id === id ? { ...r, ...updates } : r));
      localStorage.setItem("dhundo_withdrawal_requests", JSON.stringify(updated));
      return true;
    } catch {}

    return false;
  },

  /** Fetch recent contact inquiries and contact reveal clicks */
  async fetchContactInquiries(limit: number = 250): Promise<ContactInquiryRecord[]> {
    try {
      const { data, error } = await supabase
        .from("contact_inquiries")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);

      if (error || !data) return [];
      return data.map((r: any) => ({
        id: r.id,
        creatorId: r.creator_id,
        creatorName: r.creator_name || "Unknown Creator",
        contactType: (r.contact_type || "phone") as "phone" | "whatsapp" | "email" | "unlock_attempt",
        businessId: r.business_id,
        businessName: r.business_name,
        sessionId: r.session_id,
        city: r.city || "Unknown City",
        region: r.region || "Unknown Region",
        country: r.country || "India",
        countryCode: r.country_code || "IN",
        deviceType: r.device_type || "Desktop",
        createdAt: r.created_at,
      }));
    } catch {
      return [];
    }
  },

  /** Fetch city-to-creator discovery demand breakdown */
  async fetchCityDemandBreakdown(limit: number = 50): Promise<CityCreatorDemand[]> {
    try {
      const { data, error } = await supabase.rpc("get_city_creator_demand_summary", {
        p_limit: limit,
      });

      if (!error && Array.isArray(data) && data.length > 0) {
        return data.map((r: any) => ({
          city: r.city || "Unknown City",
          region: r.region || "Unknown Region",
          country: r.country || "India",
          totalCreatorViews: Number(r.total_creator_views || 0),
          uniqueCreatorsViewed: Number(r.unique_creators_viewed || 0),
          topCreators: Array.isArray(r.top_creators) ? r.top_creators : [],
          lastViewedAt: r.last_viewed_at,
        }));
      }

      // Fallback query if RPC isn't available
      const { data: rawVisits } = await supabase
        .from("website_visits")
        .select("city, region, country, creator_id, creator_name, created_at")
        .not("creator_name", "is", null)
        .neq("creator_name", "")
        .limit(2000);

      if (!rawVisits || rawVisits.length === 0) return [];

      const cityMap = new Map<string, {
        city: string;
        region: string;
        country: string;
        totalCreatorViews: number;
        creatorCounts: Map<string, { creator_id: string; creator_name: string; views: number }>;
        lastViewedAt: string;
      }>();

      rawVisits.forEach((v: any) => {
        const city = v.city || "Unknown City";
        const region = v.region || "Unknown Region";
        const key = `${city}___${region}`;
        const item = cityMap.get(key) || {
          city,
          region,
          country: v.country || "India",
          totalCreatorViews: 0,
          creatorCounts: new Map(),
          lastViewedAt: v.created_at,
        };
        item.totalCreatorViews += 1;
        const cKey = v.creator_name;
        const currentC = item.creatorCounts.get(cKey) || {
          creator_id: v.creator_id || "",
          creator_name: v.creator_name,
          views: 0,
        };
        currentC.views += 1;
        item.creatorCounts.set(cKey, currentC);
        if (new Date(v.created_at).getTime() > new Date(item.lastViewedAt).getTime()) {
          item.lastViewedAt = v.created_at;
        }
        cityMap.set(key, item);
      });

      return Array.from(cityMap.values())
        .map((item) => ({
          city: item.city,
          region: item.region,
          country: item.country,
          totalCreatorViews: item.totalCreatorViews,
          uniqueCreatorsViewed: item.creatorCounts.size,
          topCreators: Array.from(item.creatorCounts.values())
            .sort((a: any, b: any) => b.views - a.views)
            .slice(0, 5),
          lastViewedAt: item.lastViewedAt,
        }))
        .sort((a, b) => b.totalCreatorViews - a.totalCreatorViews)
        .slice(0, limit);
    } catch (e) {
      console.warn("fetchCityDemandBreakdown error:", e);
      return [];
    }
  },
};

// ── Referral Event type ────────────────────────────────────────────────────
export type ReferralEvent = {
  id: string;
  referrerId: string;
  referredCreatorId: string;
  referredSubId?: string | undefined;
  daysDelta: number; // +7 or -7
  cashDelta?: number | undefined; // INR earned
  eventType: "earned" | "reversed" | "cash_earned" | "cash_reversed";
  note: string;
  createdAt: string;
};

// ── Discount Code type ─────────────────────────────────────────────────────
export type DiscountCode = {
  id: string;
  code: string;
  discountPercent: number;
  discountType: "percentage" | "flat";
  discountValue: number;
  validityDays: number;
  validFrom: string;
  validUntil: string;
  isActive: boolean;
  usageCount: number;
  maxUses?: number | undefined;
  notes?: string;
  targetEmail?: string | undefined;
  targetPhone?: string | undefined;
  applicablePlans?: string[] | undefined;
  createdAt: string;
};

// ── Website Visit & Analytics types ───────────────────────────────────────
export interface WebsiteVisit {
  id: string;
  sessionId: string;
  path: string;
  fullUrl?: string | undefined;
  referrer?: string | undefined;
  referrerSource: string;
  city?: string | undefined;
  region?: string | undefined;
  country?: string | undefined;
  countryCode?: string | undefined;
  ipMasked?: string | undefined;
  deviceType: "Mobile" | "Desktop" | "Tablet";
  browser: string;
  os: string;
  screenResolution?: string | undefined;
  creatorId?: string | undefined;
  creatorName?: string | undefined;
  createdAt: string;
}

export interface AnalyticsSummary {
  totalViews: number;
  uniqueVisitors: number;
  topCities: { city: string; region: string; count: number; percentage: number }[];
  topSources: { source: string; count: number; percentage: number }[];
  topCreators: { creatorId: string; creatorName: string; count: number }[];
  topPages: { path: string; count: number }[];
  deviceBreakdown: { mobile: number; desktop: number; tablet: number };
  osBreakdown: { os: string; count: number }[];
  browserBreakdown: { browser: string; count: number }[];
  recentVisits: WebsiteVisit[];
}

export interface VisitorPlaceSummary {
  city: string;
  region: string;
  country: string;
  countryCode: string;
  totalVisits: number;
  uniqueVisitors: number;
  firstSeen: string;
  lastSeen: string;
}

export interface ContactInquiryRecord {
  id: string;
  creatorId: string;
  creatorName: string;
  contactType: "phone" | "whatsapp" | "email" | "unlock_attempt";
  businessId?: string;
  businessName?: string;
  sessionId?: string;
  city?: string;
  region?: string;
  country?: string;
  countryCode?: string;
  deviceType?: string;
  createdAt: string;
}

export interface CityCreatorDemand {
  city: string;
  region: string;
  country: string;
  totalCreatorViews: number;
  uniqueCreatorsViewed: number;
  topCreators: { creator_id: string; creator_name: string; views: number }[];
  lastViewedAt: string;
}



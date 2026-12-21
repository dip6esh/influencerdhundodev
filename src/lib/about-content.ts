import { MapPin, MessageCircle, Percent, ShieldCheck, type LucideIcon } from "lucide-react";

/** The About page's words, shared by the desktop page and the phone screen so they never drift apart. */

export const STORY = {
  lead: "We are building India’s most accessible hyperlocal creator discovery platform.",
  title: "Why we built Influencer Dhundo",
  intro:
    "Every city in India is full of vibrant local businesses — cafes, fashion boutiques, fitness studios, salons, and regional brands — looking to reach nearby customers. At the same time, thousands of talented local influencers and creators produce incredible content for engaged audiences in those exact neighborhoods.",
  problem:
    "Yet, working together has always been broken. Agencies charge management fees, take a cut, and keep creators and businesses locked behind opaque communication.",
  strong: "Influencer Dhundo was created to change that forever.",
  rest: "We provide a direct, searchable directory where businesses discover vetted local creators in their city and connect with them directly via Phone, WhatsApp, or Email.",
};

export const PILLARS_TITLE = "The Core Pillars of Influencer Dhundo";

export const PILLARS: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: Percent,
    title: "0% Commission on Deals",
    text: "100% of the collaboration fee goes directly to the creator. We never take a cut of your partnerships.",
  },
  {
    icon: MessageCircle,
    title: "Direct, Unfiltered Contact",
    text: "Businesses can call, WhatsApp or email creators directly to finalize campaign briefs and deliverable details.",
  },
  {
    icon: MapPin,
    title: "Hyperlocal & City Specific",
    text: "Filter by specific city, locality, niche categories, follower size, and content formats to find your exact match.",
  },
  {
    icon: ShieldCheck,
    title: "Transparent Profiles",
    text: "Clear starting rates, turnaround times, and listed Instagram metrics so there are never any hidden surprises.",
  },
];

export const SERVE = {
  title: "Good for both sides",
  text: "Designed from the ground up to empower both growing local brands and regional content creators.",
  business: {
    title: "For local businesses and brands",
    text: "Whether you run a local restaurant, an e-commerce brand, or a retail store, find creators with genuine engagement in your target city.",
    points: [
      "Search creators by city, locality & niche",
      "Direct phone, WhatsApp & email access",
      "Upfront starting collaboration prices",
      "100% free account creation for businesses",
    ],
  },
  creator: {
    title: "For creators and influencers",
    text: "Get discovered by businesses looking for your exact niche without relying on agency representation or cold outreach.",
    points: [
      "3-day free trial on signup with instant public listing",
      "Keep 100% of your earnings — 0% commission",
      "Earn +7 bonus days for every creator you invite",
      "Transparent control over your starting collaboration rate",
    ],
  },
};

export const CTA = {
  badge: "Have questions or want to partner?",
  title: "We’re here to help you grow",
  text: "Have feedback, partnership inquiries, or need support? Our team is always ready to assist creators and businesses across India.",
  email: "mailto:influencerdhundo@gmail.com",
};

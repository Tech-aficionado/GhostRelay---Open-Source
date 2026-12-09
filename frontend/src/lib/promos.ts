/**
 * House promos: other projects by GhostRelay's maker.
 *
 * Privacy rules for this feature (GhostRelay's pitch is "no tracking"):
 * - Plain static links only. No ad network, no third-party script, no pixel.
 *   Images are real screenshots/artwork from the apps themselves, bundled in
 *   src/assets/promos and served from GhostRelay's own origin, never hot-linked.
 * - GhostRelay records nothing about who sees or clicks a promo. Attribution
 *   lives on the destination: UTM parameters for websites, and the Play Store
 *   `referrer` parameter for Android apps (shows up in Play Console).
 * - Links open with rel="noopener noreferrer", so the destination does not
 *   receive the GhostRelay page URL in the Referer header.
 *
 * Order matters: PROMOS[0] is the featured app everywhere (landing page, the
 * "alias created" prompt, and the first day of the dashboard card rotation).
 * To add, remove, or reorder a project, edit PROMOS below.
 */

import type { StaticImageData } from "next/image";

import aaeFeature from "@/assets/promos/ai-agent-empire-feature.webp";
import aaeIcon from "@/assets/promos/ai-agent-empire-icon.webp";
import aaeScreen from "@/assets/promos/ai-agent-empire-screen.webp";
import fitIcon from "@/assets/promos/fitrack-icon.webp";
import fitScreen from "@/assets/promos/fitrack-screen.webp";
import quizIcon from "@/assets/promos/quizify-icon.webp";
import quizScreen from "@/assets/promos/quizify-screen.webp";
import zipScreen from "@/assets/promos/ziplink-screen.webp";

export type PromoPlacement = "landing" | "dashboard" | "alias_created";

export interface Promo {
  id: string;
  name: string;
  tagline: string;
  /** Short platform label shown as a pill. */
  platform: "Android" | "Web";
  /** Call-to-action text on the card. */
  cta: string;
  /** Destination without tracking parameters. */
  baseUrl: string;
  /** Inline SVG path data, drawn on a 24x24 stroke icon (fallback when no appIcon). */
  icon: string;
  /** The app's real launcher icon, when it has one. */
  appIcon?: StaticImageData;
  /** A real screen from the app: a phone screen for Android, a page for Web. */
  screenshot: StaticImageData;
  /** Wide store artwork, used for the featured slot. */
  banner?: StaticImageData;
}

export const PROMOS: Promo[] = [
  {
    id: "ai-agent-empire",
    name: "AI Agent Empire",
    tagline: "Idle tycoon game. Hire AI agents, research tech, prestige and go viral.",
    platform: "Android",
    cta: "Get it on Google Play",
    baseUrl: "https://play.google.com/store/apps/details?id=com.aiagentempire.ai_agent_empire",
    icon: "M3 21h18M5 21V10l7-5 7 5v11M9 21v-6h6v6",
    appIcon: aaeIcon,
    screenshot: aaeScreen,
    banner: aaeFeature,
  },
  {
    id: "ziplink",
    name: "ZipLink",
    tagline: "Fast, self-hostable URL shortener. Open source, like GhostRelay.",
    platform: "Web",
    cta: "Try ZipLink",
    baseUrl: "https://ziplink.0xshiv.dev",
    icon: "M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71",
    screenshot: zipScreen,
  },
  {
    id: "quizify",
    name: "Quizify",
    tagline: "AI-generated quizzes, Quiz Arena battles, daily quests, XP and streaks.",
    platform: "Android",
    cta: "Get it on Google Play",
    baseUrl: "https://play.google.com/store/apps/details?id=com.quizify.mobile",
    icon: "M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3M12 17h.01M12 22a10 10 0 100-20 10 10 0 000 20z",
    appIcon: quizIcon,
    screenshot: quizScreen,
  },
  {
    id: "fitrack-ai",
    name: "FiTrack AI",
    tagline: "AI fitness coach: workout and nutrition plans, barcode food lookup, step tracking.",
    platform: "Android",
    cta: "Get it on Google Play",
    baseUrl: "https://play.google.com/store/apps/details?id=com.fittrackai.fit_track_ai_mobile",
    icon: "M22 12h-4l-3 9L9 3l-3 9H2",
    appIcon: fitIcon,
    screenshot: fitScreen,
  },
];

export const FEATURED_PROMO = PROMOS[0];
export const OTHER_PROMOS = PROMOS.slice(1);

export const MAKER_URL = "https://0xshiv.dev";

const UTM_SOURCE = "ghostrelay";
const UTM_MEDIUM = "house_promo";
const UTM_CAMPAIGN = "cross_promo";

/**
 * Add attribution parameters for a placement. Play Store links get a
 * `referrer` value (Google Play passes it to Play Console install attribution);
 * every other link gets standard UTM parameters.
 */
export function promoHref(baseUrl: string, placement: PromoPlacement, content: string): string {
  const params = new URLSearchParams({
    utm_source: UTM_SOURCE,
    utm_medium: UTM_MEDIUM,
    utm_campaign: UTM_CAMPAIGN,
    utm_content: `${placement}_${content}`,
  });

  const url = new URL(baseUrl);
  if (url.hostname === "play.google.com") {
    url.searchParams.set("referrer", params.toString());
  } else {
    params.forEach((value, key) => url.searchParams.set(key, value));
  }
  return url.toString();
}

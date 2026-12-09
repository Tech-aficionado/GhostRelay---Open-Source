"use client";

import { useState } from "react";
import { PROMOS, promoHref, type Promo } from "@/lib/promos";

const DISMISS_KEY = "ghostrelay.promo.dismissedAt";
const DISMISS_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

interface PromoState {
  promo: Promo | null;
}

/**
 * Pick today's promo, or none if the user dismissed the card recently.
 * Runs once on mount (the dashboard only renders on the client), reads only
 * localStorage, and sends nothing anywhere.
 */
function initialState(): PromoState {
  if (typeof window === "undefined" || PROMOS.length === 0) return { promo: null };

  const now = Date.now();
  try {
    const dismissedAt = Number(window.localStorage.getItem(DISMISS_KEY));
    if (dismissedAt && now - dismissedAt < DISMISS_DAYS * DAY_MS) return { promo: null };
  } catch {
    // Storage blocked (private mode): show the card, dismissal just won't stick.
  }

  // Rotate one project per day so the card stays small.
  const index = Math.floor(now / DAY_MS) % PROMOS.length;
  return { promo: PROMOS[index] };
}

/**
 * One small, dismissible promo card at the bottom of dashboard pages.
 * Dismissing hides it for 30 days on this browser.
 */
export default function DashboardPromoCard() {
  const [{ promo }, setState] = useState<PromoState>(initialState);

  if (!promo) return null;

  const dismiss = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Ignore: storage unavailable.
    }
    setState({ promo: null });
  };

  return (
    <aside
      aria-label="From the maker of GhostRelay"
      className="mt-10 glass-card rounded-xl p-4 flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-3 border border-[var(--relay-border)]"
    >
      <div className="hidden sm:flex w-10 h-10 shrink-0 rounded-lg bg-[var(--relay-primary)]/8 border border-[var(--relay-primary)]/15 items-center justify-center text-[var(--relay-primary)]">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={promo.icon} />
        </svg>
      </div>

      {/* On phones: text + close button share row one, the CTA wraps to row two. */}
      <div className="flex-1 min-w-0 basis-[calc(100%-3rem)] sm:basis-auto">
        <p className="text-[10px] uppercase tracking-wider font-semibold text-[var(--relay-text-dim)] mb-0.5">
          From the maker of GhostRelay
        </p>
        <p className="text-sm text-[var(--relay-text)]">
          <span className="font-semibold">{promo.name}</span>
          <span className="text-[var(--relay-text-muted)]"> · {promo.tagline}</span>
        </p>
      </div>

      <a
        href={promoHref(promo.baseUrl, "dashboard", promo.id)}
        target="_blank"
        rel="noopener noreferrer"
        className="order-3 sm:order-none shrink-0 text-xs font-semibold text-[var(--relay-primary)] border border-[var(--relay-primary)]/30 hover:bg-[var(--relay-primary)]/10 px-3 py-2 rounded-lg transition-smooth whitespace-nowrap"
      >
        {promo.platform === "Android" ? "Get on Play" : "Open"}
        <span className="sr-only"> {promo.name} (opens in a new tab)</span>
      </a>

      <button
        type="button"
        onClick={dismiss}
        aria-label="Hide this for 30 days"
        title="Hide for 30 days"
        className="order-2 sm:order-none shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-[var(--relay-text-dim)] hover:text-[var(--relay-text)] hover:bg-[var(--relay-card-hover)] transition-smooth"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </aside>
  );
}

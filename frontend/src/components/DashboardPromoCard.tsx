"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { PROMOS, promoHref, type Promo } from "@/lib/promos";

const DISMISS_KEY = "ghostrelay.promo.dismissedAt";
const DISMISS_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;
const ROTATE_MS = 8000;

function dismissedRecently(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const dismissedAt = Number(window.localStorage.getItem(DISMISS_KEY));
    return Boolean(dismissedAt) && Date.now() - dismissedAt < DISMISS_DAYS * DAY_MS;
  } catch {
    return false;
  }
}

/**
 * One promo at a time on dashboard pages, with every app reachable.
 * Swipe or use the arrows. It also advances on its own until the reader takes over.
 */
export default function DashboardPromoCard() {
  const [hidden, setHidden] = useState(true);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const startX = useRef<number | null>(null);

  useEffect(() => {
    setHidden(dismissedRecently());
  }, []);

  useEffect(() => {
    if (hidden || paused || PROMOS.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % PROMOS.length);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [hidden, paused]);

  if (hidden || PROMOS.length === 0) return null;

  const promo: Promo = PROMOS[index % PROMOS.length];
  const shot = promo.appIcon ?? promo.screenshot;

  const go = (next: number) => {
    setPaused(true);
    setIndex((next + PROMOS.length) % PROMOS.length);
  };

  const dismiss = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // Storage unavailable: hiding lasts for this view only.
    }
    setHidden(true);
  };

  return (
    <aside
      aria-roledescription="carousel"
      aria-label="From the maker of GhostRelay"
      className="mt-10 glass-card rounded-2xl border border-[var(--relay-border)] overflow-hidden"
      onTouchStart={(event) => {
        startX.current = event.changedTouches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        if (startX.current == null) return;
        const delta = (event.changedTouches[0]?.clientX ?? startX.current) - startX.current;
        startX.current = null;
        if (delta > 40) go(index - 1);
        else if (delta < -40) go(index + 1);
      }}
    >
      <div className="flex items-center gap-3 p-4">
        <span className="relative w-14 h-14 shrink-0 rounded-xl overflow-hidden border border-[var(--relay-border)] bg-black">
          <Image src={shot} alt="" fill sizes="56px" className="object-cover object-left-top" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] uppercase tracking-wider font-semibold text-[var(--relay-text-dim)]">
            From the maker · {index + 1} of {PROMOS.length}
          </p>
          <p className="text-sm font-semibold text-[var(--relay-text)] truncate">{promo.name}</p>
          <p className="text-xs text-[var(--relay-text-muted)] line-clamp-2">{promo.tagline}</p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          aria-label="Hide these for 30 days"
          className="shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-[var(--relay-text-dim)] hover:text-[var(--relay-text)] hover:bg-[var(--relay-card-hover)]"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>

      <div className="flex items-center gap-2 px-4 pb-4">
        <button
          type="button"
          onClick={() => go(index - 1)}
          aria-label="Previous app"
          className="w-9 h-9 rounded-xl border border-[var(--relay-border)] text-[var(--relay-text-muted)] hover:text-[var(--relay-text)]"
        >
          ‹
        </button>
        <a
          href={promoHref(promo.baseUrl, "dashboard", promo.id)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 text-center text-xs font-semibold text-[var(--relay-primary)] border border-[var(--relay-primary)]/30 hover:bg-[var(--relay-primary)]/10 px-3 py-2.5 rounded-xl"
        >
          {promo.platform === "Android" ? "Get on Play" : "Open"}
          <span className="sr-only"> {promo.name} (opens in a new tab)</span>
        </a>
        <button
          type="button"
          onClick={() => go(index + 1)}
          aria-label="Next app"
          className="w-9 h-9 rounded-xl border border-[var(--relay-border)] text-[var(--relay-text-muted)] hover:text-[var(--relay-text)]"
        >
          ›
        </button>
      </div>

      <div className="flex justify-center gap-1.5 pb-4" role="tablist" aria-label="Apps">
        {PROMOS.map((item, itemIndex) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={itemIndex === index}
            aria-label={item.name}
            onClick={() => go(itemIndex)}
            className={`h-1.5 rounded-full transition-all ${
              itemIndex === index ? "w-5 bg-[var(--relay-primary)]" : "w-1.5 bg-[var(--relay-border)]"
            }`}
          />
        ))}
      </div>
    </aside>
  );
}

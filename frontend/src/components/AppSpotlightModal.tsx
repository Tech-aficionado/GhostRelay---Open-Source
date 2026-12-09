"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { FEATURED_PROMO, OTHER_PROMOS, promoHref } from "@/lib/promos";

const OPT_OUT_KEY = "ghostrelay.promo.afterCreate.optOut";

/**
 * Whether to show the "alias created" spotlight. It shows after every new
 * alias unless the user ticked "Don't show this again" on this browser.
 * Reads localStorage only; nothing is sent anywhere.
 */
export function shouldShowAppSpotlight(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(OPT_OUT_KEY) !== "1";
  } catch {
    return true;
  }
}

interface AppSpotlightModalProps {
  /** The alias that was just created. */
  address: string;
  onCopy: (address: string) => void;
  onClose: () => void;
}

/**
 * Shown right after an alias is created: confirms the new address (with a
 * Copy button, so the prompt is useful on its own) and then spotlights the
 * maker's other apps, featured app first. Static links and bundled images
 * only; see src/lib/promos.ts.
 */
export default function AppSpotlightModal({ address, onCopy, onClose }: AppSpotlightModalProps) {
  const [optOut, setOptOut] = useState(false);
  const doneRef = useRef<HTMLButtonElement>(null);
  const featured = FEATURED_PROMO;

  const close = useCallback(() => {
    if (optOut) {
      try {
        window.localStorage.setItem(OPT_OUT_KEY, "1");
      } catch {
        // Storage unavailable: the prompt will simply show again next time.
      }
    }
    onClose();
  }, [optOut, onClose]);

  // Focus starts on "Done" so keyboard users aren't stranded.
  useEffect(() => {
    doneRef.current?.focus();
  }, []);

  // Escape closes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  return (
    <div className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center px-0 sm:px-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-up" onClick={close} aria-hidden="true" />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="spotlight-title"
        className="relative glass-card w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl z-10 max-h-[92vh] overflow-y-auto animate-fade-up"
      >
        <div className="sm:hidden w-10 h-1 bg-[var(--relay-border)] rounded-full mx-auto mt-3" aria-hidden="true" />

        {/* Alias confirmation */}
        <div className="px-5 sm:px-6 pt-5 sm:pt-6 pb-5 border-b border-[var(--relay-border)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 shrink-0 rounded-xl bg-[var(--relay-success)]/12 border border-[var(--relay-success)]/25 text-[var(--relay-success)] flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--relay-text)]">Alias created</p>
                <p className="font-mono text-xs sm:text-sm text-[var(--relay-primary)] truncate">{address}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onCopy(address)}
              className="icon-btn shrink-0"
              aria-label={`Copy ${address}`}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2" /><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" /></svg>
              Copy
            </button>
          </div>
        </div>

        {/* Spotlight */}
        <div className="px-5 sm:px-6 pt-5 pb-2">
          <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-[var(--relay-text-dim)] mb-1">
            From the maker of GhostRelay
          </p>
          <h2 id="spotlight-title" className="text-lg sm:text-xl font-bold text-[var(--relay-text)] tracking-tight mb-4">
            Check out our other apps
          </h2>

          {/* Featured app */}
          <a
            href={promoHref(featured.baseUrl, "alias_created", featured.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="group block rounded-2xl border border-[var(--relay-primary)]/35 bg-[var(--relay-bg)]/40 overflow-hidden hover:border-[var(--relay-primary)] transition-smooth"
          >
            {featured.banner && (
              <Image
                src={featured.banner}
                alt={`${featured.name} store artwork`}
                sizes="(min-width: 640px) 460px, 92vw"
                className="w-full h-auto block"
              />
            )}
            <div className="flex items-center gap-3 p-4">
              {featured.appIcon && (
                <Image src={featured.appIcon} alt="" width={44} height={44} className="rounded-xl border border-[var(--relay-border)] shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[var(--relay-text)] text-sm sm:text-base">{featured.name}</p>
                <p className="text-xs sm:text-sm text-[var(--relay-text-muted)] leading-snug">{featured.tagline}</p>
              </div>
            </div>
            <div className="px-4 pb-4">
              <span className="flex items-center justify-center gap-2 w-full bg-[var(--relay-primary)] group-hover:bg-[var(--relay-primary-hover)] text-white font-semibold px-5 py-3 rounded-xl text-sm transition-smooth">
                {featured.cta}
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="7" y1="17" x2="17" y2="7" /><polyline points="7 7 17 7 17 17" /></svg>
                <span className="sr-only">(opens in a new tab)</span>
              </span>
            </div>
          </a>

          {/* Other apps */}
          <ul className="mt-3 divide-y divide-[var(--relay-border)] rounded-2xl border border-[var(--relay-border)] overflow-hidden">
            {OTHER_PROMOS.map((promo) => (
              <li key={promo.id}>
                <a
                  href={promoHref(promo.baseUrl, "alias_created", promo.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 px-3 py-2.5 hover:bg-[var(--relay-card-hover)] transition-smooth"
                >
                  <span className="relative w-11 h-11 shrink-0 rounded-lg overflow-hidden border border-[var(--relay-border)] bg-black">
                    <Image
                      src={promo.appIcon ?? promo.screenshot}
                      alt=""
                      fill
                      sizes="44px"
                      className={promo.appIcon ? "object-cover" : "object-cover object-left-top"}
                    />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold text-[var(--relay-text)]">{promo.name}</span>
                    <span className="block text-xs text-[var(--relay-text-muted)] truncate">{promo.tagline}</span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-[var(--relay-primary)] border border-[var(--relay-primary)]/30 px-2.5 py-1.5 rounded-lg">
                    {promo.platform === "Android" ? "Play" : "Open"}
                    <span className="sr-only"> {promo.name} (opens in a new tab)</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 mt-2 border-t border-[var(--relay-border)]">
          <label className="inline-flex items-center gap-2 text-xs text-[var(--relay-text-dim)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={optOut}
              onChange={(e) => setOptOut(e.target.checked)}
              className="w-4 h-4 accent-[var(--relay-primary)]"
            />
            Don&apos;t show this again
          </label>
          <button
            ref={doneRef}
            type="button"
            onClick={close}
            className="bg-[var(--relay-card-hover)] hover:bg-[var(--relay-border)] text-[var(--relay-text)] font-semibold px-5 py-2.5 rounded-xl text-sm transition-smooth"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

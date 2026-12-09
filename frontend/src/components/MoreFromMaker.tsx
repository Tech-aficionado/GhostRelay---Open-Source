import { MAKER_URL, PROMOS, promoHref } from "@/lib/promos";

function PromoIcon({ path }: { path: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

/**
 * Landing-page section promoting the maker's other projects.
 * Static links only: see src/lib/promos.ts for the privacy rules.
 */
export default function MoreFromMaker() {
  return (
    <section aria-labelledby="more-from-maker" className="px-6 md:px-10 lg:px-16 py-24 max-w-6xl mx-auto">
      <div className="text-center mb-14">
        <div className="accent-line w-12 mx-auto mb-6"></div>
        <h2 id="more-from-maker" className="text-2xl md:text-4xl font-bold mb-4 tracking-tight">
          More From the Maker of GhostRelay
        </h2>
        <p className="text-[var(--relay-text-muted)] max-w-lg mx-auto text-sm md:text-base">
          GhostRelay is built by one developer. These are other things I build.
          Plain links, no trackers.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {PROMOS.map((promo) => (
          <a
            key={promo.id}
            href={promoHref(promo.baseUrl, "landing", promo.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="feature-card glass-card p-6 rounded-xl text-left group flex flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--relay-primary)]"
          >
            <div className="flex items-center justify-between mb-5">
              <div className="w-10 h-10 rounded-lg bg-[var(--relay-primary)]/8 border border-[var(--relay-primary)]/15 flex items-center justify-center text-[var(--relay-primary)] group-hover:bg-[var(--relay-primary)]/15 transition-smooth">
                <PromoIcon path={promo.icon} />
              </div>
              <span className="badge-pill bg-[var(--relay-card-hover)] text-[var(--relay-text-dim)] border border-[var(--relay-border)]">
                {promo.platform}
              </span>
            </div>
            <h3 className="text-base font-semibold mb-2 text-[var(--relay-text)]">{promo.name}</h3>
            <p className="text-[var(--relay-text-muted)] text-sm leading-relaxed flex-1">{promo.tagline}</p>
            <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--relay-primary)]">
              {promo.cta}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
                <line x1="7" y1="17" x2="17" y2="7" />
                <polyline points="7 7 17 7 17 17" />
              </svg>
              <span className="sr-only">(opens in a new tab)</span>
            </span>
          </a>
        ))}
      </div>

      <p className="text-center mt-8 text-sm text-[var(--relay-text-dim)]">
        See everything at{" "}
        <a
          href={promoHref(MAKER_URL, "landing", "portfolio")}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--relay-primary)] hover:underline"
        >
          0xshiv.dev
        </a>
      </p>
    </section>
  );
}

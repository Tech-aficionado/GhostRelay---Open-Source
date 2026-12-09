import Image from "next/image";
import PromoShot from "@/components/PromoShot";
import { FEATURED_PROMO, MAKER_URL, OTHER_PROMOS, promoHref } from "@/lib/promos";

function ArrowIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
      <line x1="7" y1="17" x2="17" y2="7" />
      <polyline points="7 7 17 7 17 17" />
    </svg>
  );
}

/**
 * Landing-page section promoting the maker's other projects. The first entry
 * of PROMOS is shown as a large featured card; the rest follow as smaller
 * cards. Static links and bundled images only: see src/lib/promos.ts.
 */
export default function MoreFromMaker() {
  const featured = FEATURED_PROMO;

  return (
    <section aria-labelledby="more-from-maker" className="px-6 md:px-10 lg:px-16 py-24 max-w-6xl mx-auto">
      <div className="text-center mb-14">
        <span className="eyebrow mb-6">More apps</span>
        <h2 id="more-from-maker" className="text-2xl md:text-4xl font-bold mb-4 tracking-[-0.03em] text-balance">
          More From the Maker of GhostRelay
        </h2>
        <p className="text-[var(--relay-text-muted)] max-w-lg mx-auto text-sm md:text-base">
          GhostRelay is built by one developer. These are other things I build.
          Plain links, no trackers.
        </p>
      </div>

      {/* Featured app */}
      <a
        href={promoHref(featured.baseUrl, "landing", featured.id)}
        target="_blank"
        rel="noopener noreferrer"
        className="group glass-card pricing-popular relative grid md:grid-cols-[1.25fr_1fr] gap-6 md:gap-8 items-center rounded-3xl p-4 sm:p-6 mb-4 overflow-hidden"
      >
        {featured.banner && (
          <div className="relative overflow-hidden rounded-2xl border border-[var(--relay-border)]">
            <Image
              src={featured.banner}
              alt={`${featured.name} store artwork`}
              sizes="(min-width: 768px) 560px, 92vw"
              className="w-full h-auto block transition-transform duration-500 group-hover:scale-[1.02]"
            />
          </div>
        )}
        <div className="px-1 sm:px-2 pb-2 md:pb-0">
          <div className="flex items-center gap-3 mb-4">
            {featured.appIcon && (
              <Image src={featured.appIcon} alt="" width={48} height={48} className="rounded-xl border border-[var(--relay-border)]" />
            )}
            <div>
              <span className="badge-pill bg-[var(--relay-success)]/10 text-[var(--relay-success)] border border-[var(--relay-success)]/25 mb-1">
                Featured game
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-[var(--relay-text)] tracking-tight">{featured.name}</h3>
            </div>
          </div>
          <p className="text-[var(--relay-text-muted)] text-sm sm:text-base leading-relaxed mb-6">{featured.tagline}</p>
          <span className="inline-flex items-center gap-2 bg-[var(--relay-primary)] group-hover:bg-[var(--relay-primary-hover)] text-white font-semibold px-5 py-3 rounded-xl text-sm transition-smooth btn-glow">
            {featured.cta}
            <ArrowIcon />
            <span className="sr-only">(opens in a new tab)</span>
          </span>
        </div>
      </a>

      {/* Other apps */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {OTHER_PROMOS.map((promo) => (
          <a
            key={promo.id}
            href={promoHref(promo.baseUrl, "landing", promo.id)}
            target="_blank"
            rel="noopener noreferrer"
            className="feature-card glass-card p-4 rounded-2xl text-left group flex flex-col"
          >
            <PromoShot promo={promo} heightClass="h-52" />
            <div className="px-2 pt-5 pb-1 flex flex-col flex-1">
              <div className="flex items-center justify-between gap-3 mb-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  {promo.appIcon ? (
                    <Image src={promo.appIcon} alt="" width={28} height={28} className="rounded-lg border border-[var(--relay-border)] shrink-0" />
                  ) : (
                    <span className="w-7 h-7 icon-tile shrink-0">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={promo.icon} /></svg>
                    </span>
                  )}
                  <h3 className="text-base font-semibold text-[var(--relay-text)] truncate">{promo.name}</h3>
                </div>
                <span className="badge-pill bg-[var(--relay-card-hover)] text-[var(--relay-text-dim)] border border-[var(--relay-border)] shrink-0">
                  {promo.platform}
                </span>
              </div>
              <p className="text-[var(--relay-text-muted)] text-sm leading-relaxed flex-1">{promo.tagline}</p>
              <span className="mt-5 pt-4 border-t border-[var(--relay-border)] inline-flex items-center gap-1.5 text-sm font-medium text-[var(--relay-primary)]">
                {promo.cta}
                <ArrowIcon />
                <span className="sr-only">(opens in a new tab)</span>
              </span>
            </div>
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

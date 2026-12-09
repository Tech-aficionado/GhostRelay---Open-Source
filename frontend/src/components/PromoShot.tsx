import Image from "next/image";
import type { Promo } from "@/lib/promos";

interface PromoShotProps {
  promo: Promo;
  /** Height class of the stage, e.g. "h-48". */
  heightClass?: string;
  /** Width class of the phone frame for Android apps. */
  phoneWidthClass?: string;
  sizes?: string;
}

/**
 * A real screen from the app, framed as a phone (Android apps) or a browser
 * window (web apps), on a soft brand-gradient stage. The bottom of the frame is
 * clipped by the stage so it reads like a device rising out of the card.
 */
export default function PromoShot({
  promo,
  heightClass = "h-48",
  phoneWidthClass = "w-[46%] max-w-[150px]",
  sizes = "(min-width: 1024px) 160px, 40vw",
}: PromoShotProps) {
  const isPhone = promo.platform === "Android";

  return (
    <div
      className={`promo-stage relative ${heightClass} overflow-hidden rounded-xl border border-[var(--relay-border)]`}
    >
      {isPhone ? (
        <div
          className={`promo-device absolute left-1/2 top-5 -translate-x-1/2 ${phoneWidthClass} rounded-[1.4rem] border-[5px] border-[#1b2033] bg-black shadow-2xl shadow-black/50 overflow-hidden`}
        >
          <Image
            src={promo.screenshot}
            alt={`${promo.name} app screen`}
            sizes={sizes}
            className="w-full h-auto block"
          />
        </div>
      ) : (
        <div className="promo-device absolute left-[7%] right-[7%] top-6 rounded-lg border border-[var(--relay-border)] bg-[#0b0f1c] shadow-2xl shadow-black/50 overflow-hidden">
          <div className="flex items-center gap-1 px-2.5 py-1.5 border-b border-white/5 bg-white/[0.03]" aria-hidden="true">
            <span className="w-1.5 h-1.5 rounded-full bg-[#f43f5e]/70" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#f59e0b]/70" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#06d6a0]/70" />
          </div>
          <Image
            src={promo.screenshot}
            alt={`${promo.name} home page`}
            sizes="(min-width: 1024px) 320px, 80vw"
            className="w-full h-auto block"
          />
        </div>
      )}
    </div>
  );
}

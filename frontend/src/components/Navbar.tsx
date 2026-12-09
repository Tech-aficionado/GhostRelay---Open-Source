"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Logo from "./Logo";

const LINKS = [
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/about", label: "About" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Tighten the bar and strengthen its background once the page scrolls.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    const frame = requestAnimationFrame(onScroll); // pick up a restored scroll position
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 px-3 sm:px-6 pt-3">
      <div
        className={`max-w-6xl mx-auto rounded-2xl border transition-smooth backdrop-blur-2xl ${
          scrolled || mobileOpen
            ? "bg-[var(--relay-surface)]/85 border-[var(--relay-border)] shadow-lg shadow-black/20"
            : "bg-[var(--relay-bg)]/60 border-[var(--relay-border)]/60"
        }`}
      >
        <div className="flex justify-between items-center pl-4 pr-2 sm:pl-5 sm:pr-2.5 py-2">
          <Link href="/" className="flex items-center" aria-label="GhostRelay home">
            <Logo size={28} showText={true} />
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-0.5">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm text-[var(--relay-text-muted)] hover:text-[var(--relay-text)] transition-colors font-medium px-3.5 py-2 rounded-lg hover:bg-[var(--relay-card-hover)]"
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-2">
            <Link
              href="/dashboard"
              className="text-sm text-[var(--relay-text-muted)] hover:text-[var(--relay-text)] font-medium px-3.5 py-2 rounded-lg transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/dashboard"
              className="group inline-flex items-center gap-1.5 text-sm bg-[var(--relay-primary)] hover:bg-[var(--relay-primary-hover)] text-white font-semibold pl-4 pr-3.5 py-2 rounded-xl transition-smooth btn-glow"
            >
              Get Started
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="transition-transform group-hover:translate-x-0.5"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            </Link>
          </div>

          {/* Mobile hamburger */}
          <button
            className="md:hidden text-[var(--relay-text)] p-2 rounded-lg hover:bg-[var(--relay-card-hover)] transition-smooth"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {mobileOpen ? (
                <path d="M18 6L6 18M6 6l12 12" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h10" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="md:hidden px-3 pb-3 pt-1 animate-fade-up">
            <div className="flex flex-col gap-0.5 border-t border-[var(--relay-border)] pt-2">
              {LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-sm text-[var(--relay-text-muted)] hover:text-[var(--relay-text)] font-medium px-3 py-2.5 rounded-lg hover:bg-[var(--relay-card-hover)]"
                  onClick={() => setMobileOpen(false)}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/dashboard"
                className="mt-2 block text-sm bg-[var(--relay-primary)] text-white font-semibold px-5 py-3 rounded-xl text-center"
                onClick={() => setMobileOpen(false)}
              >
                Get Started
              </Link>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}

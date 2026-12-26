"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, Phone, X } from "lucide-react";
import { navLinks, site } from "@/lib/site";

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled || open
          ? "border-b border-white/10 bg-ink-900/90 py-2 backdrop-blur-xl"
          : "bg-transparent py-4"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/#home" className="flex min-w-0 items-center gap-2.5 sm:gap-3" onClick={() => setOpen(false)}>
          <Image
            src="/logo.png"
            alt={`${site.name} logo`}
            width={48}
            height={48}
            className="h-10 w-10 shrink-0 rounded-full ring-1 ring-gold-500/40 sm:h-11 sm:w-11"
            priority
          />
          <span className="min-w-0 leading-tight">
            <span className="block truncate font-display text-[15px] font-semibold text-white sm:text-lg">
              {site.shortName}
            </span>
            <span className="block truncate text-[9.5px] font-medium tracking-[0.18em] text-gold-400 uppercase sm:text-[11px] sm:tracking-[0.2em]">
              Construction Services
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full px-4 py-2 text-sm font-medium text-white/80 transition hover:text-gold-300"
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <a
            href={site.phoneHref}
            className="btn-gold hidden !px-5 !py-2.5 text-sm whitespace-nowrap md:inline-flex"
          >
            <Phone className="h-4 w-4" /> Call Now
          </a>
          <a
            href={site.phoneHref}
            aria-label="Call us"
            className="grid h-10 w-10 place-items-center rounded-full bg-gold-500 text-ink-950 md:hidden"
          >
            <Phone className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-white lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        className={`overflow-hidden transition-[max-height] duration-300 lg:hidden ${
          open ? "max-h-[32rem]" : "max-h-0"
        }`}
      >
        <nav className="mx-auto flex max-w-7xl flex-col gap-1 px-4 pt-4 pb-6" aria-label="Mobile">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="rounded-xl px-4 py-3 text-base font-medium text-white/90 hover:bg-white/5 hover:text-gold-300"
            >
              {l.label}
            </Link>
          ))}
          <a href={site.phoneHref} className="btn-gold mt-3">
            <Phone className="h-4 w-4" /> {site.phone}
          </a>
        </nav>
      </div>
    </header>
  );
}

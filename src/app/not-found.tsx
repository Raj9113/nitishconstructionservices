import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "404 — Page Not Found",
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#0B0B0D] px-4 text-center text-zinc-100">
      <p className="font-mono text-sm font-semibold tracking-[0.25em] text-[#EAB308] uppercase">
        404 Error
      </p>
      <h1 className="mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
        Page Not Found
      </h1>
      <p className="mt-3 max-w-md text-sm text-zinc-400">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex items-center justify-center rounded-full bg-[#EAB308] px-6 py-2.5 text-sm font-semibold text-black transition hover:bg-[#FACC15]"
      >
        Return to Home
      </Link>
    </div>
  );
}

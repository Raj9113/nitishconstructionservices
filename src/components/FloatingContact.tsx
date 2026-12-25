import { Phone } from "lucide-react";
import { site, whatsappLink } from "@/lib/site";
import { WhatsAppIcon } from "./icons";

/** Floating WhatsApp + Call buttons — always one tap away from contacting you. */
export default function FloatingContact() {
  return (
    <div className="fixed right-4 bottom-4 z-40 flex flex-col gap-3 sm:right-6 sm:bottom-6">
      <a
        href={site.phoneHref}
        aria-label="Call us"
        className="grid h-12 w-12 place-items-center rounded-full bg-gold-500 text-ink-950 shadow-xl shadow-black/30 transition hover:scale-110 sm:hidden"
      >
        <Phone className="h-5 w-5" />
      </a>
      <a
        href={whatsappLink("Hello Nitish Construction Services, I'd like to discuss a construction project.")}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat on WhatsApp"
        className="group relative grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-xl shadow-black/30 transition hover:scale-110"
      >
        <span className="absolute inset-0 animate-ping rounded-full bg-[#25D366]/40" />
        <WhatsAppIcon className="relative h-7 w-7" />
        <span className="pointer-events-none absolute right-16 hidden rounded-lg bg-ink-900 px-3 py-1.5 text-sm whitespace-nowrap text-white opacity-0 shadow-lg transition group-hover:opacity-100 sm:block">
          Chat with us
        </span>
      </a>
    </div>
  );
}

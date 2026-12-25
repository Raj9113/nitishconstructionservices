import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { site, whatsappLink } from "@/lib/site";
import ContactForm from "./ContactForm";
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "./icons";

export default function Contact() {
  const items = [
    { Icon: Phone, label: "Call us", value: site.phone, href: site.phoneHref },
    { Icon: WhatsAppIcon, label: "WhatsApp", value: "Chat with us instantly", href: whatsappLink() },
    { Icon: Mail, label: "Email", value: site.email, href: `mailto:${site.email}` },
    { Icon: MapPin, label: "Service area", value: site.address },
    { Icon: Clock, label: "Working hours", value: site.hours },
  ];

  return (
    <section id="contact" className="relative overflow-hidden bg-ink-900 py-24 text-white">
      <div className="bg-blueprint absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]" />
      <div className="relative mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-5 lg:px-8">
        <div className="lg:col-span-2">
          <span className="eyebrow !text-gold-400">Contact Us</span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">Let&apos;s Talk About Your Project</h2>
          <p className="mt-4 text-lg text-white/60">
            Call, WhatsApp or send us your details — we&apos;ll arrange a free site visit and estimate.
          </p>

          <ul className="mt-10 space-y-4">
            {items.map(({ Icon, label, value, href }) => {
              const inner = (
                <>
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gold-500/10 text-gold-400 ring-1 ring-gold-500/20 transition group-hover:bg-gold-500 group-hover:text-ink-950">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs tracking-widest text-white/50 uppercase">{label}</span>
                    <span className="block font-medium break-words text-white">{value}</span>
                  </span>
                </>
              );
              return (
                <li key={label}>
                  {href ? (
                    <a
                      href={href}
                      target={href.startsWith("http") ? "_blank" : undefined}
                      rel="noopener noreferrer"
                      className="group flex items-center gap-4"
                    >
                      {inner}
                    </a>
                  ) : (
                    <div className="group flex items-center gap-4">{inner}</div>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="mt-10 flex gap-3">
            {[
              { href: site.socials.facebook, Icon: FacebookIcon, label: "Facebook" },
              { href: site.socials.instagram, Icon: InstagramIcon, label: "Instagram" },
            ].map(({ href, Icon, label }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-white/80 transition hover:border-gold-400 hover:text-gold-300"
              >
                <Icon className="h-4 w-4" /> {label}
              </a>
            ))}
          </div>
        </div>

        <div className="lg:col-span-3">
          <ContactForm />
        </div>
      </div>

      <div className="relative mx-auto mt-16 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl border border-white/10">
          <iframe
            title="Our location"
            src={`https://www.google.com/maps?q=${encodeURIComponent(site.mapQuery)}&output=embed`}
            className="h-80 w-full grayscale-[60%] invert-[90%] hue-rotate-180"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </section>
  );
}

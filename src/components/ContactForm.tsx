"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { getSupabase, type Enquiry } from "@/lib/supabase";
import { services, whatsappLink } from "@/lib/site";
import { WhatsAppIcon } from "./icons";

type Status = "idle" | "sending" | "sent" | "error";

const field =
  "w-full rounded-xl border border-ink-900/10 bg-white px-4 py-3 text-ink-900 placeholder:text-ink-600/40 outline-none transition focus:border-gold-500 focus:ring-4 focus:ring-gold-500/15";

const toWhatsAppText = (e: Enquiry) =>
  [
    "Hello Nitish Construction Services, I'd like a quote.",
    `Name: ${e.name}`,
    `Phone: ${e.phone}`,
    e.email && `Email: ${e.email}`,
    e.service && `Service: ${e.service}`,
    e.location && `Location: ${e.location}`,
    e.message && `Details: ${e.message}`,
  ]
    .filter(Boolean)
    .join("\n");

export default function ContactForm() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [last, setLast] = useState<Enquiry | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    if (data.get("company")) return; // honeypot: bots fill hidden fields

    const enquiry: Enquiry = {
      name: String(data.get("name") || "").trim(),
      phone: String(data.get("phone") || "").trim(),
      email: String(data.get("email") || "").trim() || undefined,
      service: String(data.get("service") || "") || undefined,
      location: String(data.get("location") || "").trim() || undefined,
      message: String(data.get("message") || "").trim() || undefined,
    };

    if (!/^[+\d][\d\s-]{7,}$/.test(enquiry.phone)) {
      setStatus("error");
      setError("Please enter a valid phone number.");
      return;
    }

    setLast(enquiry);
    const supabase = getSupabase();

    // Supabase not configured yet → send the enquiry through WhatsApp instead.
    if (!supabase) {
      window.open(whatsappLink(toWhatsAppText(enquiry)), "_blank", "noopener");
      setStatus("sent");
      form.reset();
      return;
    }

    setStatus("sending");
    const { error: dbError } = await supabase.from("enquiries").insert(enquiry);
    if (dbError) {
      setStatus("error");
      setError("Sorry, we couldn't send your enquiry. Please send it on WhatsApp instead.");
      return;
    }
    setStatus("sent");
    form.reset();
  }

  if (status === "sent") {
    return (
      <div className="flex h-full flex-col items-center justify-center rounded-3xl bg-white p-10 text-center shadow-xl">
        <div className="grid h-16 w-16 place-items-center rounded-full bg-gold-50 text-gold-600 ring-8 ring-gold-50/50">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h3 className="mt-6 text-2xl font-bold text-ink-900">Thank you{last?.name ? `, ${last.name.split(" ")[0]}` : ""}!</h3>
        <p className="mt-3 max-w-sm text-ink-600/80">
          We&apos;ve received your enquiry and will call you back shortly. For a faster reply, message us on WhatsApp.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {last && (
            <a
              href={whatsappLink(toWhatsAppText(last))}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3 font-semibold text-white transition hover:-translate-y-0.5"
            >
              <WhatsAppIcon className="h-5 w-5" /> Continue on WhatsApp
            </a>
          )}
          <button type="button" onClick={() => setStatus("idle")} className="rounded-full px-6 py-3 font-semibold text-ink-700 hover:text-gold-700">
            Send another enquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="rounded-3xl bg-white p-6 shadow-xl sm:p-10" noValidate={false}>
      <h3 className="text-2xl font-bold text-ink-900">Request a Free Quote</h3>
      <p className="mt-2 text-sm text-ink-600/70">Fill in your details and we&apos;ll get back to you within 24 hours.</p>

      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-700">Full name *</span>
          <input name="name" required autoComplete="name" placeholder="Your name" className={field} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-700">Phone *</span>
          <input name="phone" type="tel" required autoComplete="tel" placeholder="+91 98765 43210" className={field} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-700">Email</span>
          <input name="email" type="email" autoComplete="email" placeholder="you@example.com" className={field} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-ink-700">Service needed</span>
          <select name="service" defaultValue="" className={field}>
            <option value="">Select a service</option>
            {services.map((s) => (
              <option key={s.title}>{s.title}</option>
            ))}
            <option>Other</option>
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-sm font-medium text-ink-700">Site location</span>
          <input name="location" placeholder="City / area of your plot" className={field} />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-sm font-medium text-ink-700">Project details</span>
          <textarea
            name="message"
            rows={4}
            placeholder="Plot size, number of floors, budget, timeline…"
            className={`${field} resize-none`}
          />
        </label>
        {/* Honeypot (hidden from humans) */}
        <input name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      </div>

      {status === "error" && (
        <p className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <button type="submit" disabled={status === "sending"} className="btn-gold mt-8 w-full !py-4 text-base disabled:opacity-60">
        {status === "sending" ? (
          <>
            <Loader2 className="h-5 w-5 animate-spin" /> Sending…
          </>
        ) : (
          <>
            <Send className="h-5 w-5" /> Send Enquiry
          </>
        )}
      </button>
      <p className="mt-4 text-center text-xs text-ink-600/60">We respect your privacy. Your details are only used to contact you.</p>
    </form>
  );
}

import { Quote, Star } from "lucide-react";
import { testimonials } from "@/lib/site";

export default function Testimonials() {
  return (
    <section id="testimonials" className="bg-white py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow">Testimonials</span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">What Our Clients Say</h2>
        </div>

        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <figure
              key={i}
              className="relative flex flex-col rounded-3xl border border-ink-900/5 bg-cream p-8 transition hover:-translate-y-1 hover:shadow-xl"
            >
              <Quote className="absolute top-6 right-6 h-10 w-10 text-gold-500/20" />
              <div className="flex gap-1 text-gold-500">
                {Array.from({ length: 5 }).map((_, s) => (
                  <Star key={s} className="h-4 w-4 fill-current" />
                ))}
              </div>
              <blockquote className="mt-5 flex-1 leading-relaxed text-ink-700">“{t.text}”</blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-ink-900/10 pt-5">
                <div className="grid h-11 w-11 place-items-center rounded-full bg-ink-900 font-display font-semibold text-gold-400">
                  {t.name.charAt(0)}
                </div>
                <div>
                  <p className="font-semibold text-ink-900">{t.name}</p>
                  <p className="text-sm text-ink-600/70">{t.location}</p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

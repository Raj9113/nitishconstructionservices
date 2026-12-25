import { processSteps } from "@/lib/site";

export default function Process() {
  return (
    <section className="bg-cream py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow">How We Work</span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-ink-900 sm:text-4xl">
            A Simple, Stress-Free Process
          </h2>
        </div>

        <ol className="relative mt-16 grid gap-10 md:grid-cols-4 md:gap-6">
          <div className="absolute top-7 right-[12.5%] left-[12.5%] hidden h-px bg-gradient-to-r from-gold-500/20 via-gold-500 to-gold-500/20 md:block" />
          {processSteps.map((s, i) => (
            <li key={s.title} className="relative text-center">
              <div className="relative mx-auto grid h-14 w-14 place-items-center rounded-full bg-ink-900 font-display text-lg font-bold text-gold-400 ring-8 ring-cream">
                {i + 1}
              </div>
              <h3 className="mt-6 text-lg font-semibold text-ink-900">{s.title}</h3>
              <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-ink-600/80">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

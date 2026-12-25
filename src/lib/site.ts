// ─────────────────────────────────────────────────────────────
// All business details live here. Edit this file to update text
// across the whole website.
// ─────────────────────────────────────────────────────────────

export const site = {
  name: "Nitish Construction Services",
  shortName: "Nitish Construction",
  tagline: "We Build Your Dream Home",
  description:
    "Your one-stop solution for construction work and building your dream home. Skilled team, quality materials and honest pricing — from foundation to finishing.",
  url: "https://nitishconstructionservices.pages.dev",

  phone: "+91 95080 47136",
  phoneHref: "tel:+919508047136",
  whatsappNumber: "919508047136",
  email: "nitishconstructionservices@gmail.com",

  // TODO: replace with your exact office address / service area.
  address: "Bihar, India",
  serviceArea: "Bihar, India",
  // Used for the Google Map on the contact section.
  mapQuery: "Bihar, India",
  hours: "Mon – Sat · 9:00 AM – 7:00 PM",

  socials: {
    facebook: "https://www.facebook.com/share/1FrJw43hFp/",
    instagram: "https://instagram.com/nitishconstruction.services",
  },
};

export const whatsappLink = (message?: string) =>
  `https://wa.me/${site.whatsappNumber}${
    message ? `?text=${encodeURIComponent(message)}` : ""
  }`;

export const navLinks = [
  { label: "Home", href: "/#home" },
  { label: "Services", href: "/#services" },
  { label: "Projects", href: "/gallery/" },
  { label: "About", href: "/#about" },
  { label: "Reviews", href: "/#testimonials" },
  { label: "Contact", href: "/#contact" },
];

export const services = [
  {
    icon: "home",
    title: "House Construction",
    text: "Complete residential construction — from foundation and structure to roofing and handover.",
  },
  {
    icon: "building",
    title: "Commercial Buildings",
    text: "Shops, offices and multi-storey buildings built to code with durable, quality materials.",
  },
  {
    icon: "hammer",
    title: "Renovation & Repair",
    text: "Upgrade, extend or repair your existing home — kitchens, bathrooms, floors and more.",
  },
  {
    icon: "ruler",
    title: "Design & Planning",
    text: "Practical house plans, elevation design and estimates that fit your land and budget.",
  },
  {
    icon: "truck",
    title: "Construction Materials",
    text: "Cement, sand, bricks, steel and aggregates supplied at fair prices, delivered on site.",
  },
  {
    icon: "paint",
    title: "Interior & Finishing",
    text: "Plaster, tiling, painting, POP, false ceilings and fittings for a flawless finish.",
  },
] as const;

export const highlights = [
  {
    title: "Skilled Team",
    text: "Experienced masons, engineers and supervisors on every site.",
  },
  {
    title: "Quality Materials",
    text: "Branded, tested materials — no shortcuts on what holds your home up.",
  },
  {
    title: "Transparent Pricing",
    text: "Clear, itemised estimates with no hidden charges.",
  },
  {
    title: "On-Time Delivery",
    text: "Planned schedules and regular progress updates.",
  },
];

export const processSteps = [
  { title: "Consultation", text: "Tell us about your plot, needs and budget — call, WhatsApp or the form." },
  { title: "Site Visit & Estimate", text: "We inspect the site and share a clear plan with a detailed estimate." },
  { title: "Construction", text: "Our team builds with quality materials and keeps you updated at every stage." },
  { title: "Handover", text: "Final quality check, finishing touches and keys to your new home." },
];

// TODO: replace these with real reviews from your customers.
export const testimonials = [
  {
    name: "Customer Name",
    location: "Your City",
    text: "Replace this with a real review from a happy customer. Short, specific quotes about quality and trust work best.",
  },
  {
    name: "Customer Name",
    location: "Your City",
    text: "Mention what you built for them — a new house, renovation or commercial work — and how the experience went.",
  },
  {
    name: "Customer Name",
    location: "Your City",
    text: "Genuine reviews build trust. Ask customers for permission to use their name and a photo of the project.",
  },
];

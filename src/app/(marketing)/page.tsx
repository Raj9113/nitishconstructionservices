import { getGalleryImages } from "@/lib/gallery";
import Hero from "@/components/Hero";
import Services from "@/components/Services";
import About from "@/components/About";
import ProjectsPreview from "@/components/ProjectsPreview";
import Process from "@/components/Process";
import Testimonials from "@/components/Testimonials";
import CtaBand from "@/components/CtaBand";
import Contact from "@/components/Contact";

export default function Home() {
  const images = getGalleryImages();

  return (
    <>
      <Hero images={images} />
      <Services />
      <About image={images[2] ?? images[0]} />
      <ProjectsPreview images={images} />
      <Process />
      <Testimonials />
      <CtaBand />
      <Contact />
    </>
  );
}

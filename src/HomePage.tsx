import { domAnimation, LazyMotion, MotionConfig } from "motion/react";
import { Understand, Why } from "@/components/About";
import { Cta, Footer } from "@/components/Closing";
import { Faq } from "@/components/Faq";
import { Guide } from "@/components/Guide";
import { Header, LanguageDirectory } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Results } from "@/components/Results";
import { Tools } from "@/components/Tools";
import { ToolLibrary } from "@/components/ToolLibrary";
import { WifiTest } from "@/components/WifiTest";

export function HomePage() {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <div id="top">
          <Header />
          <main id="main">
            <Hero />
            <LanguageDirectory />
            <Results />
            <Understand />
            <Why />
            <WifiTest />
            <Tools />
            <ToolLibrary />
            <Guide />
            <Faq />
            <Cta />
          </main>
          <Footer />
        </div>
      </MotionConfig>
    </LazyMotion>
  );
}

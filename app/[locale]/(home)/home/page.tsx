import HeroSection from "@/components/landing/HeroSection";
import HowItWorksDemo from "@/components/landing/HowItWorksDemo";
import FeaturesSection from "@/components/landing/FeaturesSection";
import PreferredTimesSection from "@/components/landing/PreferredTimesSection";
import TestimonialsSection from "@/components/landing/TestimonialsSection";
import DashboardPreview from "@/components/landing/DashboardPreview";
import PricingPreview from "@/components/landing/PricingPreview";
import TrustSection from "@/components/landing/TrustSection";
import {
  ExploreClosingCTA,
  ExploreMiraIntroModal,
  ExploreSetupCTA,
} from "@/components/landing/ExploreMiraPublicLayer";

const Index = async () => {
  return (
    <>
      <ExploreMiraIntroModal />
      <HeroSection />
      <ExploreSetupCTA variant="soft" />
      <HowItWorksDemo />
      <FeaturesSection />
      <ExploreSetupCTA />
      <PreferredTimesSection />
      <ExploreSetupCTA variant="soft" />
      <TestimonialsSection />
      <DashboardPreview />
      <ExploreSetupCTA />
      <PricingPreview />
      <TrustSection />
      <ExploreClosingCTA />
    </>
  );
};

export default Index;

import Hero from "../components/home/Hero";
import FeaturedBrands from "../components/home/FeaturedBrands";
import RecommendationIntro from "../components/home/RecommendationIntro";
import HowItWorks from "../components/home/HowItWorks";
import FinalCTA from "../components/home/FinalCTA";

function Home() {
  return (
    <main className="home-page">
      <Hero />
      <FeaturedBrands />
      <RecommendationIntro />
      <HowItWorks />
      <FinalCTA />
    </main>
  );
}

export default Home;

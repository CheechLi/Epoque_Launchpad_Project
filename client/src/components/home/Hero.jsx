import { Link } from "react-router-dom";
import heroWatch from "../../assets/images/hero/hero-watch.webp";

function Hero() {
  return (
    <section className="home-hero" aria-labelledby="hero-heading">
      <div className="hero-container">
        <div className="hero-content">
          <div className="hero-eyebrow">
            <span className="hero-eyebrow-line" aria-hidden="true" />
            <span>Timeless by design</span>
          </div>

          <h1 id="hero-heading" className="hero-heading">
            Discover
            <br />
            your <em>time.</em>
          </h1>

          <p className="hero-description">
            The perfect timepiece is more than a watch. Find one that reflects
            your style, preferences, and budget.
          </p>

          <div className="hero-actions">
            <Link to="/recommend" className="hero-primary-cta">
              Find Your Watch
              <span aria-hidden="true">→</span>
            </Link>

            <Link
              to="/explore"
              state={{ resetFilters: true }}
              className="hero-secondary-cta"
            >
              Explore the collection
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        <div className="hero-visual">
          <img
            src={heroWatch}
            alt="Stainless steel wristwatch with an ivory dial resting on warm travertine stone"
            className="hero-image"
            width={1122}
            height={1402}
            loading="eager"
            fetchPriority="high"
          />
        </div>
      </div>
    </section>
  );
}

export default Hero;

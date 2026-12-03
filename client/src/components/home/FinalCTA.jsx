import { Link } from "react-router-dom";

function FinalCTA() {
  return (
    <section className="home-final-cta">
      <div className="home-final-cta-container">
        <span className="home-section-eyebrow">Your journey begins here</span>

        <h2>It's time to find your time.</h2>

        <p>Discover the timepiece that reflects who you are.</p>

        <Link to="/recommend" className="hero-primary-cta">
          Begin Your Discovery
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}

export default FinalCTA;

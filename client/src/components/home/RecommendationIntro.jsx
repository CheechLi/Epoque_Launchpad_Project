import { Link } from "react-router-dom";

function RecommendationIntro() {
  return (
    <section className="recommendation-intro">
      <div className="recommendation-intro-container">
        <div className="recommendation-preview">
          <span className="home-section-eyebrow">Personalized discovery</span>

          <h3>What matters to you?</h3>

          <div className="preview-preferences">
            <span>Brand</span>
            <span>Movement</span>
            <span>Case material</span>
            <span>Bracelet material</span>
            <span>Price range</span>
            <span>Budget</span>
          </div>

          <div className="preview-result">
            <div className="preview-result-heading">
              <strong>Preference match</strong>
              <strong>100%</strong>
            </div>

            <div className="preview-match-track">
              <div className="preview-match-fill" />
            </div>

            <small>Illustrative recommendation score</small>
          </div>
        </div>

        <div className="recommendation-intro-content">
          <span className="home-section-eyebrow">Tailored to you</span>

          <h2>
            Your style.
            <br />
            Your timepiece.
          </h2>

          <p>
            Finding the right watch should be personal. Our recommendation
            engine evaluates your preferences and budget to help you discover
            timepieces that truly suit you.
          </p>

          <Link to="/recommend" className="hero-primary-cta">
            Find Your Match
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default RecommendationIntro;

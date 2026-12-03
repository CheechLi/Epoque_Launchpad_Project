import { Link } from "react-router-dom";

function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-content">
          <div className="footer-brand">
            <Link
              to="/explore"
              className="brand-logo footer-logo"
              aria-label="Époque"
            >
              Époque<span>.</span>
            </Link>

            <p className="footer-tagline">Discover your time.</p>

            <p className="footer-description">
              Discover timepieces that reflect your style, preferences, and
              budget.
            </p>
          </div>

          <nav className="footer-navigation" aria-label="Footer navigation">
            <h3>Discover</h3>

            <Link to="/explore">Home</Link>

            <Link to="/explore">Explore Watches</Link>

            <Link to="/recommend">Find Your Watch</Link>
          </nav>
        </div>

        <div className="footer-bottom">
          <p>© {currentYear} Époque. Purdue University Launchpad F26.</p>

          <p>Built by Cheech Li.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;

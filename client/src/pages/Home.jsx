import { Link } from "react-router-dom";

function Home() {
  return (
    <main className="container home-page">
      <h1>Discover your time.</h1>

      <p>
        Discover timepieces that reflect your style, preferences, and budget.
      </p>

      <div className="home-actions">
        <Link to="/recommend" className="nav-cta">
          Find Your Watch
        </Link>

        <Link to="/explore" className="home-secondary-link">
          Explore Watches
        </Link>
      </div>
    </main>
  );
}

export default Home;

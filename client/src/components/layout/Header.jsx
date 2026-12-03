import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const menuButtonRef = useRef(null);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!menuOpen) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 769px)");

    function handleResize(event) {
      if (event.matches) {
        setMenuOpen(false);
      }
    }

    desktopQuery.addEventListener("change", handleResize);

    return () => {
      desktopQuery.removeEventListener("change", handleResize);
    };
  }, []);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="site-header">
      <div className="header-container">
        <NavLink
          to="/explore"
          end
          className="brand-logo"
          aria-label="Époque home"
          onClick={closeMenu}
        >
          Époque<span>.</span>
        </NavLink>

        <nav className="desktop-navigation" aria-label="Main navigation">
          <NavLink
            to="/explore"
            end
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
          >
            Home
          </NavLink>

          <NavLink
            to="/explore"
            className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
          >
            Explore
          </NavLink>

          <NavLink
            to="/recommend"
            className={({ isActive }) => `nav-cta${isActive ? " active" : ""}`}
          >
            Find Your Watch
          </NavLink>
        </nav>

        <button
          ref={menuButtonRef}
          type="button"
          className="mobile-menu-toggle"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((previous) => !previous)}
        >
          {menuOpen ? (
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6L18 18" />
              <path d="M18 6L6 18" />
            </svg>
          ) : (
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 6H20" />
              <path d="M4 12H20" />
              <path d="M4 18H20" />
            </svg>
          )}
        </button>
      </div>

      <nav
        id="mobile-navigation"
        className="mobile-navigation"
        aria-label="Mobile navigation"
        hidden={!menuOpen}
      >
        <NavLink
          to="/explore"
          end
          onClick={closeMenu}
          className={({ isActive }) =>
            `mobile-nav-link${isActive ? " active" : ""}`
          }
        >
          Home
        </NavLink>

        <NavLink
          to="/explore"
          onClick={closeMenu}
          className={({ isActive }) =>
            `mobile-nav-link${isActive ? " active" : ""}`
          }
        >
          Explore
        </NavLink>

        <NavLink
          to="/recommend"
          onClick={closeMenu}
          className={({ isActive }) => `nav-cta${isActive ? " active" : ""}`}
        >
          Find Your Watch
        </NavLink>
      </nav>
    </header>
  );
}

export default Header;

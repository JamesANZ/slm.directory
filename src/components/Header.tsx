import { useState } from "react";
import Link from "next/link";
import { useSession, signOut, signIn } from "next-auth/react";

export default function Header() {
  const { data: session, status } = useSession();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const closeMenu = () => {
    setIsMenuOpen(false);
  };

  return (
    <header className="site-header">
      <div className="header-content">
        <Link href="/" className="header-logo" onClick={closeMenu}>
          <h1 className="logo">SLM.DIRECTORY</h1>
        </Link>
        <button
          className="hamburger-menu"
          onClick={toggleMenu}
          aria-label="Toggle menu"
          aria-expanded={isMenuOpen}
        >
          <span className="hamburger-line"></span>
          <span className="hamburger-line"></span>
          <span className="hamburger-line"></span>
        </button>
        <nav className={`header-nav ${isMenuOpen ? "nav-open" : ""}`}>
          <Link href="/browse" className="nav-link" onClick={closeMenu}>
            Browse
          </Link>
          <Link href="/submit" className="nav-link" onClick={closeMenu}>
            Submit a Project
          </Link>
          <Link href="/careers" className="nav-link" onClick={closeMenu}>
            Careers
          </Link>
          <Link href="/resources" className="nav-link" onClick={closeMenu}>
            Resources
          </Link>
          {session && (
            <Link href="/my-listings" className="nav-link" onClick={closeMenu}>
              My Listings
            </Link>
          )}
          {status === "loading" ? (
            <span className="auth-loading">Loading...</span>
          ) : session ? (
            <div className="auth-section">
              <span className="user-info">
                {session.user?.name || session.user?.email}
              </span>
              <button
                onClick={() => {
                  closeMenu();
                  signOut();
                }}
                className="auth-button sign-out"
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                closeMenu();
                signIn();
              }}
              className="auth-button sign-in"
            >
              Sign in/Sign up
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}

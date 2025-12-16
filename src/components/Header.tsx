import Link from "next/link";
import { useSession, signOut, signIn } from "next-auth/react";

export default function Header() {
  const { data: session, status } = useSession();

  return (
    <header className="site-header">
      <div className="header-content">
        <Link href="/" className="header-logo">
          <h1 className="logo">SLM.DIRECTORY</h1>
        </Link>
        <nav className="header-nav">
          <Link href="/submit" className="nav-link">
            Submit a Model
          </Link>
          {status === "loading" ? (
            <span className="auth-loading">Loading...</span>
          ) : session ? (
            <div className="auth-section">
              <span className="user-info">
                {session.user?.name || session.user?.email}
              </span>
              <button
                onClick={() => signOut()}
                className="auth-button sign-out"
              >
                Sign out
              </button>
            </div>
          ) : (
            <button onClick={() => signIn()} className="auth-button sign-in">
              Sign in/Sign up
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}

import { signIn, signOut, useSession } from "next-auth/react";

export default function AuthButton() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return <div className="auth-loading">Loading...</div>;
  }

  if (session) {
    return (
      <div className="auth-section">
        <span className="user-info">
          Signed in as {session.user?.name || session.user?.email}
        </span>
        <button onClick={() => signOut()} className="auth-button sign-out">
          Sign out
        </button>
      </div>
    );
  }

  return (
    <div className="auth-section">
      <button onClick={() => signIn()} className="auth-button sign-in">
        Sign in
      </button>
    </div>
  );
}


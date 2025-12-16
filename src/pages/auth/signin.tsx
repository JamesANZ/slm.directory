import { signIn } from "next-auth/react";
import Head from "next/head";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function SignIn() {
  const [providers, setProviders] = useState<any>(null);

  useEffect(() => {
    // Fetch providers on client side
    fetch("/api/auth/providers")
      .then((res) => res.json())
      .then((data) => setProviders(data))
      .catch((err) => console.error("Error fetching providers:", err));
  }, []);

  const providerOrder = ["GitHub", "Google", "Facebook", "Reddit"];

  return (
    <>
      <Head>
        <title>Sign In - SLM Directory</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      </Head>
      <div className="container">
        <header>
          <h1 className="logo">SLM.DIRECTORY</h1>
          <p className="tagline">Sign in to submit or edit projects</p>
        </header>

        <main style={{ maxWidth: "500px", margin: "2rem auto" }}>
          <div className="signin-container">
            <h2>Sign In</h2>
            <p>Choose a provider to sign in:</p>
            <div className="provider-buttons">
              {providers ? (
                providerOrder
                  .filter((name) => providers[name.toLowerCase()])
                  .map((name) => {
                    const provider = providers[name.toLowerCase()];
                    return (
                      <button
                        key={provider.id}
                        onClick={() =>
                          signIn(provider.id, { callbackUrl: "/" })
                        }
                        className="provider-button"
                        style={{
                          width: "100%",
                          padding: "0.75rem 1.5rem",
                          marginBottom: "0.5rem",
                          fontSize: "1rem",
                          border: "1px solid #ccc",
                          borderRadius: "4px",
                          cursor: "pointer",
                          backgroundColor: "#fff",
                        }}
                      >
                        Sign in with {name}
                      </button>
                    );
                  })
              ) : (
                <p>Loading providers...</p>
              )}
            </div>
            <Link
              href="/"
              className="back-link"
              style={{ display: "block", marginTop: "1rem" }}
            >
              ← Back to home
            </Link>
          </div>
        </main>
      </div>
    </>
  );
}

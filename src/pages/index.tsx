import { useState, useEffect, useReducer } from "react";
import Head from "next/head";
import Link from "next/link";
import Header from "../components/Header";
import { IModel } from "../types";
import {
  initialNewsletter,
  newsletterView,
  transitionNewsletter,
} from "../lib/state/newsletter";

export default function Home() {
  const [allModels, setAllModels] = useState<IModel[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAdvantagesOpen, setIsAdvantagesOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [newsletter, dispatchNewsletter] = useReducer(
    transitionNewsletter,
    initialNewsletter,
  );
  const { showForm, isSubmitting, emailMessage, emailMessageType } =
    newsletterView(newsletter);

  useEffect(() => {
    loadModels();
  }, []);

  const loadModels = async () => {
    try {
      const response = await fetch("/api/models");
      if (!response.ok) {
        throw new Error("Failed to load models");
      }
      const models = await response.json();
      setAllModels(models);
    } catch (error) {
      console.error("Error loading models:", error);
    }
  };

  const searchModels = (query: string) => {
    setSearchQuery(query);
  };

  const filteredModels = allModels
    .filter((model) => model.featured === true)
    .filter((model) => {
      if (!searchQuery.trim()) return true;
      const searchTerm = searchQuery.toLowerCase();
      return (
        model.name.toLowerCase().includes(searchTerm) ||
        model.description.toLowerCase().includes(searchTerm) ||
        model.creator.toLowerCase().includes(searchTerm) ||
        model.parameters.toLowerCase().includes(searchTerm)
      );
    });

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      dispatchNewsletter({
        type: "invalid",
        text: "Please enter a valid email address.",
      });
      return;
    }

    dispatchNewsletter({ type: "submit" });

    try {
      const formData = new FormData();
      formData.append("email", email);

      const response = await fetch("https://formspree.io/f/xzznoqda", {
        method: "POST",
        headers: {
          Accept: "application/json",
        },
        body: formData,
      });

      if (response.ok) {
        let data;
        try {
          data = await response.json();
        } catch {
          data = { success: true };
        }

        if (data.success !== false) {
          dispatchNewsletter({
            type: "succeed",
            text: "Thanks for subscribing!",
          });
        } else {
          throw new Error(data.error || "Submission failed");
        }
      } else {
        throw new Error("Submission failed");
      }
    } catch (error: any) {
      if (
        error.message.includes("Failed to fetch") ||
        error.message.includes("NetworkError") ||
        error.name === "TypeError"
      ) {
        dispatchNewsletter({
          type: "succeed",
          text: "Thanks for subscribing!",
        });
      } else {
        dispatchNewsletter({
          type: "fail",
          text: "✗ Something went wrong. Please try again later.",
        });
      }
    }
  };

  return (
    <>
      <Head>
        <title>
          SLM.DIRECTORY - Discover Small Language Model Projects in Plain
          English
        </title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function (h, o, t, j, a, r) {
                h.hj =
                  h.hj ||
                  function () {
                    (h.hj.q = h.hj.q || []).push(arguments);
                  };
                h._hjSettings = { hjid: 6600979, hjsv: 6 };
                a = o.getElementsByTagName("head")[0];
                r = o.createElement("script");
                r.async = 1;
                r.src = t + h._hjSettings.hjid + j + h._hjSettings.hjsv;
                a.appendChild(r);
              })(window, document, "https://static.hotjar.com/c/hotjar-", ".js?sv=");
            `,
          }}
        />
      </Head>
      <Header />
      <div className="container">
        <main>
          <section className="hero">
            <h2>Explore Small Language Models (SLMs)</h2>
            <p className="intro">
              SLM Directory helps you discover Small Language Models, explain
              and list your own SLM in plain English, and explore jobs in the
              SLM ecosystem.
            </p>
            <div className="email-signup">
              {showForm ? (
                <form className="email-form" onSubmit={handleEmailSubmit}>
                  <label htmlFor="emailInput" className="sr-only">
                    Email address
                  </label>
                  <input
                    type="email"
                    id="emailInput"
                    name="email"
                    className="email-input"
                    placeholder="Paste your email address to receive updates..."
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                  <button
                    type="submit"
                    className="submit-btn"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Submitting..." : "Subscribe"}
                  </button>
                </form>
              ) : null}
              {emailMessage && (
                <div
                  className={`message ${emailMessageType}`}
                  style={{ display: "block" }}
                >
                  {emailMessage}
                </div>
              )}
            </div>
          </section>

          <section className="advantages-section">
            <button
              className="advantages-toggle"
              onClick={() => setIsAdvantagesOpen(!isAdvantagesOpen)}
              aria-expanded={isAdvantagesOpen}
            >
              <h2>Why Choose Small Language Models?</h2>
              <span className="toggle-icon">
                {isAdvantagesOpen ? "−" : "+"}
              </span>
            </button>
            <div
              className="advantages-content"
              style={{
                maxHeight: isAdvantagesOpen ? "1000px" : "0",
              }}
            >
              <p>
                <strong>Lightweight:</strong> Run on consumer hardware, edge
                devices, and mobile platforms.
              </p>
              <p>
                <strong>Privacy-Centric:</strong> Process data locally—nothing
                leaves your device.
              </p>
              <p>
                <strong>Cost-Effective:</strong> No cloud API fees or expensive
                GPU infrastructure required.
              </p>
              <p>
                <strong>Specialised:</strong> SLMs can be fine tuned for a
                specific use case, generating more accurate results.
              </p>
              <p>
                <strong>Additional Benefits:</strong> Faster inference, offline
                capable, lower energy consumption, and accessible to developers
                of all sizes.
              </p>
            </div>
          </section>

          <section className="search-section">
            <h2>Featured Projects</h2>
            <p className="browse-intro">
              Explore our curated selection of featured Small Language Model
              projects below.
              <Link href="/browse" className="inline-link">
                {" "}
                Browse all projects →
              </Link>
            </p>
            <div className="search-container">
              <input
                type="text"
                id="searchInput"
                placeholder="Search by name, description, creator, or parameters..."
                className="search-input"
                value={searchQuery}
                onChange={(e) => searchModels(e.target.value)}
              />
            </div>
            <div className="results-container">
              {filteredModels.length === 0 ? (
                <p className="no-results">
                  No projects found matching your search.
                </p>
              ) : (
                filteredModels.map((model, index) => (
                  <div
                    key={index}
                    className={`model-card ${model.featured ? "featured" : ""}`}
                  >
                    {model.featured && (
                      <span className="featured-badge">⭐ FEATURED</span>
                    )}
                    <h3 className="model-name">{model.name}</h3>
                    <p className="model-creator">By {model.creator}</p>
                    <p className="model-description">{model.description}</p>
                    <div className="model-specs">
                      <span className="spec">
                        <strong>Parameters:</strong> {model.parameters}
                      </span>
                      <span className="spec">
                        <strong>RAM:</strong> {model.ram}
                      </span>
                      <span className="spec">
                        <strong>Disk Space:</strong> {model.diskSpace}
                      </span>
                    </div>
                    {model.links && model.links.length > 0
                      ? model.links.map((linkItem, linkIndex) => (
                          <a
                            key={linkIndex}
                            href={linkItem.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="model-link"
                            style={{ marginRight: "1rem" }}
                          >
                            {linkItem.label} →
                          </a>
                        ))
                      : // Fallback for backward compatibility (shouldn't happen after migration)
                        model.link && (
                          <a
                            href={model.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="model-link"
                          >
                            View Project →
                          </a>
                        )}
                  </div>
                ))
              )}
            </div>
          </section>
        </main>

        <footer>
          <p>SLM Directory &copy; 2025</p>
        </footer>
      </div>
    </>
  );
}

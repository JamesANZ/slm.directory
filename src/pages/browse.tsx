import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Head from "next/head";
import Link from "next/link";
import Header from "../components/Header";
import { IModel } from "../types";

export default function Browse() {
  const { data: session } = useSession();
  const [allModels, setAllModels] = useState<IModel[]>([]);
  const [userProjectIds, setUserProjectIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    loadModels();
  }, []);

  useEffect(() => {
    if (session?.user) {
      loadUserProjects();
    }
  }, [session]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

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

  const loadUserProjects = async () => {
    try {
      const response = await fetch("/api/submit/my");
      if (response.ok) {
        const userProjects = await response.json();
        const ids = new Set<string>(
          userProjects.map((project: { _id: string }) => project._id),
        );
        setUserProjectIds(ids);
      }
    } catch (error) {
      console.error("Error loading user projects:", error);
    }
  };

  const sortModels = (models: IModel[]): IModel[] => {
    const featured = models.filter((model) => model.featured === true);
    const nonFeatured = models.filter((model) => model.featured !== true);

    const sortedFeatured = featured.sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    const sortedNonFeatured = nonFeatured.sort((a, b) =>
      a.name.localeCompare(b.name),
    );

    return [...sortedFeatured, ...sortedNonFeatured];
  };

  const filteredModels = searchQuery.trim()
    ? allModels.filter((model) => {
        const searchTerm = searchQuery.toLowerCase();
        return (
          model.name.toLowerCase().includes(searchTerm) ||
          model.description.toLowerCase().includes(searchTerm) ||
          model.creator.toLowerCase().includes(searchTerm) ||
          model.parameters.toLowerCase().includes(searchTerm)
        );
      })
    : sortModels(allModels);

  const totalPages = Math.ceil(filteredModels.length / itemsPerPage);
  const paginatedModels = filteredModels.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  return (
    <>
      <Head>
        <title>Browse All Projects - SLM Directory</title>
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
        <div className="page-header"></div>

        <main>
          <section className="search-section">
            <h2>Browse All Projects</h2>
            <p className="browse-intro">
              Browse the complete catalog of Small Language Model projects. Use
              the search below to filter results.
            </p>
            <div className="search-container">
              <input
                type="text"
                id="searchInput"
                placeholder="Search by name, description, creator, or parameters..."
                className="search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="results-container">
              {filteredModels.length === 0 ? (
                <p className="no-results">
                  No projects found matching your search.
                </p>
              ) : (
                <>
                  <div className="results-count">
                    Showing {paginatedModels.length} of {filteredModels.length}{" "}
                    {filteredModels.length === 1 ? "project" : "projects"}
                  </div>
                  {paginatedModels.map((model, index) => (
                    <div
                      key={model._id || index}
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
                      <div
                        style={{
                          display: "flex",
                          gap: "1rem",
                          alignItems: "center",
                          flexWrap: "wrap",
                        }}
                      >
                        {model.links && model.links.length > 0
                          ? model.links.map((linkItem, linkIndex) => (
                              <a
                                key={linkIndex}
                                href={linkItem.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="model-link"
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
                        {session?.user &&
                          model._id &&
                          userProjectIds.has(model._id) && (
                            <Link
                              href={`/edit-project/${model._id}`}
                              className="model-link"
                            >
                              Edit →
                            </Link>
                          )}
                      </div>
                    </div>
                  ))}
                  {totalPages > 1 && (
                    <div className="pagination">
                      <button
                        className="pagination-button"
                        onClick={() =>
                          setCurrentPage((prev) => Math.max(1, prev - 1))
                        }
                        disabled={currentPage === 1}
                      >
                        Previous
                      </button>
                      <span className="pagination-info">
                        Page {currentPage} of {totalPages}
                      </span>
                      <button
                        className="pagination-button"
                        onClick={() =>
                          setCurrentPage((prev) =>
                            Math.min(totalPages, prev + 1),
                          )
                        }
                        disabled={currentPage === totalPages}
                      >
                        Next
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </section>
        </main>

        <footer>
          <p>SLM Directory &copy; 2025 |</p>
        </footer>
      </div>
    </>
  );
}

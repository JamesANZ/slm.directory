import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Head from "next/head";
import Link from "next/link";
import Header from "../components/Header";

interface Job {
  _id: string;
  jobTitle: string;
  companyName: string;
  location: string;
  jobType: string;
  description: string;
  requirements?: string;
  applicationLink: string;
  salaryRange?: string;
  experienceLevel?: string;
  category?: string;
  featured: boolean;
  createdAt: string;
}

export default function Careers() {
  const { data: session } = useSession();
  const [allJobs, setAllJobs] = useState<Job[]>([]);
  const [userJobIds, setUserJobIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [filterJobType, setFilterJobType] = useState<string>("");
  const [filterLocation, setFilterLocation] = useState<string>("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    loadJobs();
  }, []);

  useEffect(() => {
    if (session?.user) {
      loadUserJobs();
    }
  }, [session]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterJobType, filterLocation]);

  const loadJobs = async () => {
    try {
      const response = await fetch("/api/jobs");
      if (!response.ok) {
        throw new Error("Failed to load jobs");
      }
      const jobs = await response.json();
      setAllJobs(jobs);
    } catch (error) {
      console.error("Error loading jobs:", error);
    }
  };

  const loadUserJobs = async () => {
    try {
      const response = await fetch("/api/jobs/my");
      if (response.ok) {
        const userJobs = await response.json();
        const ids = new Set<string>(userJobs.map((job: Job) => job._id));
        setUserJobIds(ids);
      }
    } catch (error) {
      console.error("Error loading user jobs:", error);
    }
  };

  const filteredJobs = allJobs.filter((job) => {
    const searchTerm = searchQuery.toLowerCase();
    const matchesSearch =
      !searchQuery ||
      job.jobTitle.toLowerCase().includes(searchTerm) ||
      job.companyName.toLowerCase().includes(searchTerm) ||
      job.description.toLowerCase().includes(searchTerm) ||
      job.location.toLowerCase().includes(searchTerm) ||
      (job.category && job.category.toLowerCase().includes(searchTerm));

    const matchesJobType = !filterJobType || job.jobType === filterJobType;
    const matchesLocation =
      !filterLocation ||
      job.location.toLowerCase().includes(filterLocation.toLowerCase());

    return matchesSearch && matchesJobType && matchesLocation;
  });

  const totalPages = Math.ceil(filteredJobs.length / itemsPerPage);
  const paginatedJobs = filteredJobs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  const uniqueJobTypes = Array.from(
    new Set(allJobs.map((job) => job.jobType)),
  ).sort();

  const uniqueLocations = Array.from(
    new Set(allJobs.map((job) => job.location)),
  )
    .sort()
    .slice(0, 10); // Limit to top 10 locations for filter

  return (
    <>
      <Head>
        <title>Careers - SLM Directory</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      </Head>
      <Header />
      <div className="container">
        <div className="page-header">
          <h1>AI & SLM Careers</h1>
          <p className="tagline">
            Find your next opportunity in AI, machine learning, and language
            models
          </p>
          <nav className="main-nav">
            <Link href="/" className="nav-link">
              ← Home
            </Link>
            <Link href="/post-job" className="nav-link">
              Post a Job
            </Link>
          </nav>
        </div>

        <main>
          <section className="search-section">
            <div className="search-container">
              <input
                type="text"
                id="searchInput"
                placeholder="Search by title, company, description, or location..."
                className="search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="filters-container" style={{ marginTop: "1rem" }}>
              <select
                value={filterJobType}
                onChange={(e) => setFilterJobType(e.target.value)}
                style={{
                  padding: "0.5rem",
                  marginRight: "1rem",
                  borderRadius: "4px",
                  border: "1px solid #ccc",
                }}
              >
                <option value="">All Job Types</option>
                {uniqueJobTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>

              <select
                value={filterLocation}
                onChange={(e) => setFilterLocation(e.target.value)}
                style={{
                  padding: "0.5rem",
                  borderRadius: "4px",
                  border: "1px solid #ccc",
                }}
              >
                <option value="">All Locations</option>
                {uniqueLocations.map((location) => (
                  <option key={location} value={location}>
                    {location}
                  </option>
                ))}
              </select>
            </div>

            <div className="results-container" style={{ marginTop: "2rem" }}>
              {filteredJobs.length === 0 ? (
                <p className="no-results">
                  No jobs found matching your search criteria.
                </p>
              ) : (
                <>
                  <div className="results-count">
                    Showing {paginatedJobs.length} of {filteredJobs.length}{" "}
                    {filteredJobs.length === 1 ? "job" : "jobs"}
                  </div>
                  {paginatedJobs.map((job) => (
                    <div
                      key={job._id}
                      className={`model-card ${job.featured ? "featured" : ""}`}
                    >
                      {job.featured && (
                        <span className="featured-badge">⭐ FEATURED</span>
                      )}
                      <h3 className="model-name">{job.jobTitle}</h3>
                      <p className="model-creator">
                        {job.companyName} • {job.location} • {job.jobType}
                      </p>
                      {job.salaryRange && (
                        <p style={{ marginTop: "0.5rem", fontWeight: "bold" }}>
                          {job.salaryRange}
                        </p>
                      )}
                      {job.experienceLevel && (
                        <p style={{ marginTop: "0.25rem", fontSize: "0.9rem" }}>
                          Experience: {job.experienceLevel}
                        </p>
                      )}
                      {job.category && (
                        <p style={{ marginTop: "0.25rem", fontSize: "0.9rem" }}>
                          Category: {job.category}
                        </p>
                      )}
                      <p className="model-description">{job.description}</p>
                      {job.requirements && (
                        <div style={{ marginTop: "1rem" }}>
                          <strong>Requirements:</strong>
                          <p style={{ marginTop: "0.5rem" }}>
                            {job.requirements}
                          </p>
                        </div>
                      )}
                      <div
                        style={{
                          marginTop: "1rem",
                          display: "flex",
                          gap: "1rem",
                          alignItems: "center",
                        }}
                      >
                        <a
                          href={
                            job.applicationLink.startsWith("http")
                              ? job.applicationLink
                              : `mailto:${job.applicationLink}`
                          }
                          target={
                            job.applicationLink.startsWith("http")
                              ? "_blank"
                              : undefined
                          }
                          rel={
                            job.applicationLink.startsWith("http")
                              ? "noopener noreferrer"
                              : undefined
                          }
                          className="model-link"
                          style={{ display: "inline-block" }}
                        >
                          Apply Now →
                        </a>
                        {session?.user && userJobIds.has(job._id) && (
                          <Link
                            href={`/edit-job/${job._id}`}
                            className="model-link"
                            style={{ display: "inline-block" }}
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
          <p>SLM Directory &copy; 2025</p>
        </footer>
      </div>
    </>
  );
}

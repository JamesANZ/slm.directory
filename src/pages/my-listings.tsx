import { useEffect, useReducer } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import Header from "../components/Header";
import { transitionListingsLoad } from "../lib/state/listings-load";
import { ReviewStatus, isReviewStatus } from "../lib/state/review";

interface Job {
  _id: string;
  jobTitle: string;
  companyName: string;
  location: string;
  jobType: string;
  status: ReviewStatus;
  featured: boolean;
  createdAt: string;
}

interface Project {
  _id: string;
  name: string;
  creator: string;
  status: ReviewStatus;
  featured: boolean;
  createdAt: string;
}

export default function MyListings() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [listings, dispatchListings] = useReducer(
    transitionListingsLoad<Job, Project>,
    { status: "loading", jobs: [], projects: [] },
  );
  const { jobs, projects } = listings;
  const isLoading = listings.status === "loading";

  // Redirect to sign in if not authenticated
  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/signin?callbackUrl=/my-listings");
    }
  }, [status, router]);

  // Load user's listings
  useEffect(() => {
    if (status === "authenticated") {
      loadListings();
    }
  }, [status]);

  const loadListings = async () => {
    dispatchListings({ type: "start" });
    let jobsData: Job[] | null = null;
    let projectsData: Project[] | null = null;
    try {
      const [jobsResponse, projectsResponse] = await Promise.all([
        fetch("/api/jobs/my"),
        fetch("/api/submit/my"),
      ]);

      if (jobsResponse.ok) {
        jobsData = await jobsResponse.json();
      }

      if (projectsResponse.ok) {
        projectsData = await projectsResponse.json();
      }

      dispatchListings({
        type: "loaded",
        jobs: jobsData,
        projects: projectsData,
      });
    } catch (error) {
      console.error("Error loading listings:", error);
      // A parse failure after one list was read still keeps that list.
      if (jobsData || projectsData) {
        dispatchListings({
          type: "loaded",
          jobs: jobsData,
          projects: projectsData,
        });
      } else {
        dispatchListings({ type: "fail" });
      }
    }
  };

  const handleDeleteJob = async (jobId: string, jobTitle: string) => {
    if (
      !confirm(
        `Are you sure you want to delete "${jobTitle}"? This action cannot be undone.`,
      )
    ) {
      return;
    }

    try {
      const response = await fetch(`/api/jobs/${jobId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        // Refresh the listings
        await loadListings();
      } else {
        const error = await response.json();
        alert(`Failed to delete job: ${error.error || "Unknown error"}`);
      }
    } catch (error) {
      console.error("Error deleting job:", error);
      alert("Failed to delete job. Please try again.");
    }
  };

  const handleDeleteProject = async (
    projectId: string,
    projectName: string,
  ) => {
    if (
      !confirm(
        `Are you sure you want to delete "${projectName}"? This action cannot be undone.`,
      )
    ) {
      return;
    }

    try {
      const response = await fetch(`/api/submit/${projectId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        // Refresh the listings
        await loadListings();
      } else {
        const error = await response.json();
        alert(`Failed to delete project: ${error.error || "Unknown error"}`);
      }
    } catch (error) {
      console.error("Error deleting project:", error);
      alert("Failed to delete project. Please try again.");
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getStatusBadge = (status: string) => {
    const statusColors: Record<ReviewStatus, string> = {
      approved: "#28a745",
      pending: "#ffc107",
      rejected: "#dc3545",
    };
    const color = isReviewStatus(status) ? statusColors[status] : "#6c757d";
    return (
      <span
        style={{
          display: "inline-block",
          padding: "0.25rem 0.5rem",
          borderRadius: "4px",
          backgroundColor: color,
          color: "white",
          fontSize: "0.875rem",
          fontWeight: "500",
          textTransform: "capitalize",
        }}
      >
        {status}
      </span>
    );
  };

  // Show loading state while checking authentication
  if (status === "loading" || isLoading) {
    return (
      <>
        <Head>
          <title>My Listings - SLM Directory</title>
          <meta
            name="viewport"
            content="width=device-width, initial-scale=1.0"
          />
          <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        </Head>
        <Header />
        <div className="container">
          <p>Loading...</p>
        </div>
      </>
    );
  }

  // Don't render if not authenticated (will redirect)
  if (status === "unauthenticated") {
    return null;
  }

  return (
    <>
      <Head>
        <title>My Listings - SLM Directory</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      </Head>
      <Header />
      <div className="container">
        <div className="page-header">
          <h1>My Listings</h1>
          <p className="tagline">
            Manage your job postings and project listings
          </p>
          <nav className="main-nav">
            <Link href="/" className="nav-link">
              ← Home
            </Link>
            <Link href="/post-job" className="nav-link">
              Post a Job
            </Link>
            <Link href="/submit" className="nav-link">
              Submit a Project
            </Link>
          </nav>
        </div>

        <main>
          <section style={{ marginBottom: "3rem" }}>
            <h2 style={{ marginBottom: "1.5rem" }}>Job Listings</h2>
            {jobs.length === 0 ? (
              <p style={{ color: "#666", fontStyle: "italic" }}>
                You haven't posted any jobs yet.{" "}
                <Link href="/post-job" className="inline-link">
                  Post your first job →
                </Link>
              </p>
            ) : (
              <div className="results-container">
                {jobs.map((job) => (
                  <div
                    key={job._id}
                    className={`model-card ${job.featured ? "featured" : ""}`}
                  >
                    {job.featured && (
                      <span className="featured-badge">⭐ FEATURED</span>
                    )}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        marginBottom: "0.5rem",
                      }}
                    >
                      <div>
                        <h3 className="model-name">{job.jobTitle}</h3>
                        <p className="model-creator">
                          {job.companyName} • {job.location} • {job.jobType}
                        </p>
                      </div>
                      {getStatusBadge(job.status)}
                    </div>
                    <p style={{ fontSize: "0.875rem", color: "#666" }}>
                      Posted: {formatDate(job.createdAt)}
                    </p>
                    <div
                      style={{
                        display: "flex",
                        gap: "1rem",
                        marginTop: "1rem",
                        alignItems: "center",
                      }}
                    >
                      <Link
                        href={`/edit-job/${job._id}`}
                        className="model-link"
                        style={{ display: "inline-block" }}
                      >
                        Edit Job →
                      </Link>
                      <button
                        onClick={() => handleDeleteJob(job._id, job.jobTitle)}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#dc3545",
                          cursor: "pointer",
                          fontSize: "0.875rem",
                          textDecoration: "underline",
                          padding: 0,
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 style={{ marginBottom: "1.5rem" }}>Project Listings</h2>
            {projects.length === 0 ? (
              <p style={{ color: "#666", fontStyle: "italic" }}>
                You haven't submitted any projects yet.{" "}
                <Link href="/submit" className="inline-link">
                  Submit your first project →
                </Link>
              </p>
            ) : (
              <div className="results-container">
                {projects.map((project) => (
                  <div
                    key={project._id}
                    className={`model-card ${project.featured ? "featured" : ""}`}
                  >
                    {project.featured && (
                      <span className="featured-badge">⭐ FEATURED</span>
                    )}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "flex-start",
                        marginBottom: "0.5rem",
                      }}
                    >
                      <div>
                        <h3 className="model-name">{project.name}</h3>
                        <p className="model-creator">By {project.creator}</p>
                      </div>
                      {getStatusBadge(project.status)}
                    </div>
                    <p style={{ fontSize: "0.875rem", color: "#666" }}>
                      Submitted: {formatDate(project.createdAt)}
                    </p>
                    <div
                      style={{
                        display: "flex",
                        gap: "1rem",
                        marginTop: "1rem",
                        alignItems: "center",
                      }}
                    >
                      <Link
                        href={`/edit-project/${project._id}`}
                        className="model-link"
                        style={{ display: "inline-block" }}
                      >
                        Edit Project →
                      </Link>
                      <button
                        onClick={() =>
                          handleDeleteProject(project._id, project.name)
                        }
                        style={{
                          background: "none",
                          border: "none",
                          color: "#dc3545",
                          cursor: "pointer",
                          fontSize: "0.875rem",
                          textDecoration: "underline",
                          padding: 0,
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>

        <footer>
          <p>SLM Directory &copy; 2025</p>
        </footer>
      </div>
    </>
  );
}

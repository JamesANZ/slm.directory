import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import Header from "../components/Header";

interface Job {
  _id: string;
  jobTitle: string;
  companyName: string;
  location: string;
  jobType: string;
  status: string;
  featured: boolean;
  createdAt: string;
}

interface Project {
  _id: string;
  name: string;
  creator: string;
  status: string;
  featured: boolean;
  createdAt: string;
}

export default function MyListings() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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
    try {
      setIsLoading(true);
      const [jobsResponse, projectsResponse] = await Promise.all([
        fetch("/api/jobs/my"),
        fetch("/api/submit/my"),
      ]);

      if (jobsResponse.ok) {
        const jobsData = await jobsResponse.json();
        setJobs(jobsData);
      }

      if (projectsResponse.ok) {
        const projectsData = await projectsResponse.json();
        setProjects(projectsData);
      }
    } catch (error) {
      console.error("Error loading listings:", error);
    } finally {
      setIsLoading(false);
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
    const statusColors: Record<string, string> = {
      approved: "#28a745",
      pending: "#ffc107",
      rejected: "#dc3545",
    };
    const color = statusColors[status] || "#6c757d";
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
                    <Link
                      href={`/edit-job/${job._id}`}
                      className="model-link"
                      style={{ marginTop: "1rem", display: "inline-block" }}
                    >
                      Edit Job →
                    </Link>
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
                    <Link
                      href={`/edit-project/${project._id}`}
                      className="model-link"
                      style={{ marginTop: "1rem", display: "inline-block" }}
                    >
                      Edit Project →
                    </Link>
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

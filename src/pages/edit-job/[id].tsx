import { useState, useEffect, useReducer } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import Header from "../../components/Header";
import { PostJobRequest } from "../../types";
import {
  editScreenView,
  initialEditScreen,
  transitionEditScreen,
} from "../../lib/state/edit-screen";

interface Job extends PostJobRequest {
  _id: string;
  createdAt: string;
}

export default function EditJob() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { id } = router.query;
  const [screen, dispatchScreen] = useReducer(
    transitionEditScreen,
    initialEditScreen,
  );
  const { isLoading, isSubmitting, message } = editScreenView(screen);

  const [formData, setFormData] = useState<PostJobRequest>({
    userEmail: "",
    jobTitle: "",
    companyName: "",
    location: "",
    jobType: "Full-time",
    description: "",
    requirements: "",
    applicationLink: "",
    salaryRange: "",
    experienceLevel: undefined,
    category: "",
    featured: false,
  });

  // Redirect to sign in if not authenticated
  useEffect(() => {
    if (status === "unauthenticated") {
      router.push(`/auth/signin?callbackUrl=/edit-job/${id}`);
    }
  }, [status, router, id]);

  // Set user email when session is available
  useEffect(() => {
    if (session?.user?.email) {
      setFormData((prev) => ({
        ...prev,
        userEmail: session.user.email || "",
      }));
    }
  }, [session]);

  // Load job data
  useEffect(() => {
    if (status === "authenticated" && id && typeof id === "string") {
      loadJob(id);
    }
  }, [status, id]);

  const loadJob = async (jobId: string) => {
    dispatchScreen({ type: "loadStart" });
    try {
      const response = await fetch(`/api/jobs/${jobId}`);
      if (!response.ok) {
        if (response.status === 404) {
          dispatchScreen({ type: "loadFailure", text: "Job not found" });
          setTimeout(() => router.push("/careers"), 2000);
          return;
        } else if (response.status === 403) {
          dispatchScreen({
            type: "loadFailure",
            text: "You don't have permission to edit this job",
          });
          setTimeout(() => router.push("/careers"), 2000);
          return;
        }
        throw new Error("Failed to load job");
      }
      const job: Job = await response.json();
      setFormData({
        userEmail: job.userEmail,
        jobTitle: job.jobTitle,
        companyName: job.companyName,
        location: job.location,
        jobType: job.jobType,
        description: job.description,
        requirements: job.requirements || "",
        applicationLink: job.applicationLink,
        salaryRange: job.salaryRange || "",
        experienceLevel: job.experienceLevel,
        category: job.category || "",
        featured: job.featured,
      });
      dispatchScreen({ type: "loadSuccess" });
    } catch (error: any) {
      dispatchScreen({
        type: "loadFailure",
        text: error.message || "Failed to load job. Please try again.",
      });
    }
  };

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
    dispatchScreen({ type: "form", event: { type: "dismiss" } });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || typeof id !== "string") return;

    dispatchScreen({ type: "form", event: { type: "submit" } });

    try {
      const response = await fetch(`/api/jobs/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.errors
            ? Array.isArray(data.errors)
              ? data.errors.join(", ")
              : data.errors
            : data.error || "Failed to update",
        );
      }

      dispatchScreen({
        type: "form",
        event: {
          type: "announce",
          outcome: "success",
          text: "Job updated successfully! Redirecting...",
        },
      });

      setTimeout(() => {
        router.push("/careers");
      }, 1500);
    } catch (error: any) {
      dispatchScreen({
        type: "form",
        event: {
          type: "announce",
          outcome: "error",
          text: error.message || "Failed to update job. Please try again.",
        },
      });
    } finally {
      dispatchScreen({ type: "form", event: { type: "finish" } });
    }
  };

  // Show loading state while checking authentication or loading job
  if (status === "loading" || isLoading) {
    return (
      <>
        <Head>
          <title>Edit Job - SLM Directory</title>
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

  // Don't render form if not authenticated (will redirect)
  if (status === "unauthenticated") {
    return null;
  }

  return (
    <>
      <Head>
        <title>Edit Job - SLM Directory</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      </Head>
      <Header />
      <div className="container">
        <div className="page-header">
          <h1>Edit Job Listing</h1>
          <p className="tagline">Update your job posting</p>
          <nav className="main-nav">
            <Link href="/" className="nav-link">
              ← Home
            </Link>
            <Link href="/careers" className="nav-link">
              Browse Jobs
            </Link>
          </nav>
        </div>

        <main>
          <form onSubmit={handleSubmit} className="submit-form">
            <div className="form-section">
              <h2>Job Information</h2>

              <div className="form-group">
                <label htmlFor="jobTitle">
                  Job Title <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="jobTitle"
                  name="jobTitle"
                  value={formData.jobTitle}
                  onChange={handleChange}
                  required
                  maxLength={200}
                  placeholder="e.g., Senior ML Engineer"
                />
              </div>

              <div className="form-group">
                <label htmlFor="companyName">
                  Company Name <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="companyName"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  required
                  maxLength={200}
                  placeholder="e.g., AI Innovations Inc."
                />
              </div>

              <div className="form-group">
                <label htmlFor="location">
                  Location <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="location"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  required
                  maxLength={200}
                  placeholder="e.g., Remote, San Francisco, CA, or Hybrid"
                />
              </div>

              <div className="form-group">
                <label htmlFor="jobType">
                  Job Type <span className="required">*</span>
                </label>
                <select
                  id="jobType"
                  name="jobType"
                  value={formData.jobType}
                  onChange={handleChange}
                  required
                >
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Contract">Contract</option>
                  <option value="Internship">Internship</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="description">
                  Job Description <span className="required">*</span>
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  required
                  maxLength={5000}
                  rows={8}
                  placeholder="Describe the role, responsibilities, and what makes it exciting. Must be related to AI, ML, or language models."
                />
                <small className="char-count">
                  {formData.description.length}/5000 characters
                </small>
              </div>

              <div className="form-group">
                <label htmlFor="requirements">Requirements (Optional)</label>
                <textarea
                  id="requirements"
                  name="requirements"
                  value={formData.requirements}
                  onChange={handleChange}
                  maxLength={2000}
                  rows={5}
                  placeholder="List required qualifications, skills, and experience"
                />
                <small className="char-count">
                  {formData.requirements?.length || 0}/2000 characters
                </small>
              </div>

              <div className="form-group">
                <label htmlFor="applicationLink">
                  Application Link or Email <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="applicationLink"
                  name="applicationLink"
                  value={formData.applicationLink}
                  onChange={handleChange}
                  required
                  placeholder="https://company.com/careers or jobs@company.com"
                />
              </div>
            </div>

            <div className="form-section">
              <h2>Additional Details (Optional)</h2>

              <div className="form-group">
                <label htmlFor="salaryRange">Salary Range</label>
                <input
                  type="text"
                  id="salaryRange"
                  name="salaryRange"
                  value={formData.salaryRange}
                  onChange={handleChange}
                  maxLength={100}
                  placeholder="e.g., $100k-$150k, $50/hour"
                />
              </div>

              <div className="form-group">
                <label htmlFor="experienceLevel">Experience Level</label>
                <select
                  id="experienceLevel"
                  name="experienceLevel"
                  value={formData.experienceLevel || ""}
                  onChange={handleChange}
                >
                  <option value="">Select experience level</option>
                  <option value="Entry">Entry</option>
                  <option value="Mid">Mid</option>
                  <option value="Senior">Senior</option>
                  <option value="Executive">Executive</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="category">Category</label>
                <input
                  type="text"
                  id="category"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  maxLength={100}
                  placeholder="e.g., Engineering, Research, Product"
                />
              </div>
            </div>

            <div className="form-section">
              <div className="form-group">
                <p
                  style={{
                    padding: "1rem",
                    background: "#f5f5f5",
                    borderRadius: "4px",
                  }}
                >
                  <strong>Note:</strong> The featured status cannot be changed
                  here. If you want to change the featured status, please create
                  a new listing.
                </p>
              </div>
            </div>

            {message && (
              <div className={`message ${message.type}`}>{message.text}</div>
            )}

            <div className="form-actions">
              <button
                type="submit"
                className="submit-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Updating..." : "Update Job"}
              </button>
            </div>
          </form>
        </main>

        <footer>
          <p>SLM Directory &copy; 2025</p>
        </footer>
      </div>
    </>
  );
}

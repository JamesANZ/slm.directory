import { useState, useEffect, useReducer } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import Header from "../components/Header";
import { PostJobRequest } from "../types";
import {
  formActionView,
  initialFormAction,
  transitionFormAction,
} from "../lib/state/form-action";

export default function PostJob() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [formState, dispatchForm] = useReducer(
    transitionFormAction,
    initialFormAction,
  );
  const { isSubmitting, message } = formActionView(formState);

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
      router.push("/auth/signin?callbackUrl=/post-job");
    }
  }, [status, router]);

  // Set user email when session is available
  useEffect(() => {
    if (session?.user?.email) {
      setFormData((prev) => ({
        ...prev,
        userEmail: session.user.email || "",
      }));
    }
  }, [session]);

  // Handle Stripe callback
  useEffect(() => {
    const { success, canceled, session_id } = router.query;
    if (success === "true" && session_id) {
      dispatchForm({
        type: "notify",
        outcome: "success",
        text: "Payment successful! Your job is now featured.",
      });
    } else if (canceled === "true") {
      dispatchForm({
        type: "notify",
        outcome: "error",
        text: "Payment was canceled. Your job has been posted but is not featured.",
      });
    }
  }, [router.query]);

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
    dispatchForm({ type: "dismiss" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    dispatchForm({ type: "submit" });

    try {
      const response = await fetch("/api/jobs", {
        method: "POST",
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
            : data.error || "Failed to submit",
        );
      }

      dispatchForm({
        type: "announce",
        outcome: "success",
        text: formData.featured
          ? "Job posted! You'll be redirected to complete payment for featured listing."
          : "Job posted successfully! It will be displayed on the careers page shortly.",
      });

      // If featured, redirect to payment
      if (formData.featured && data.requiresPayment) {
        try {
          const checkoutResponse = await fetch(
            "/api/stripe/create-job-checkout-session",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                jobId: data.jobId,
                userEmail: session?.user?.email,
              }),
            },
          );

          const checkoutData = await checkoutResponse.json();

          if (!checkoutResponse.ok) {
            throw new Error(
              checkoutData.error || "Failed to create checkout session",
            );
          }

          if (checkoutData.url) {
            window.location.href = checkoutData.url;
            return;
          }
        } catch (error: any) {
          dispatchForm({
            type: "announce",
            outcome: "error",
            text:
              error.message ||
              "Failed to redirect to payment. Your job has been posted but is not featured.",
          });
        }
      } else {
        // Reset form for non-featured jobs
        setFormData({
          userEmail: session?.user?.email || "",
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
      }
    } catch (error: any) {
      dispatchForm({
        type: "announce",
        outcome: "error",
        text: error.message || "Failed to post job. Please try again.",
      });
    } finally {
      dispatchForm({ type: "finish" });
    }
  };

  // Show loading state while checking authentication
  if (status === "loading") {
    return (
      <>
        <Head>
          <title>Post a Job - SLM Directory</title>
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
        <title>Post a Job - SLM Directory</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      </Head>
      <Header />
      <div className="container">
        <div className="page-header">
          <h1>Post a Job</h1>
          <p className="tagline">
            Post your AI, ML, or language model job opening to reach qualified
            candidates
          </p>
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
              <h2>Listing Options</h2>

              <div className="form-group">
                <label className="listing-options-label">
                  Choose your listing type <span className="required">*</span>
                </label>
                <div className="listing-options">
                  <label
                    className={`listing-option ${!formData.featured ? "selected" : ""}`}
                  >
                    <input
                      type="radio"
                      name="featured"
                      value="false"
                      checked={!formData.featured}
                      onChange={() =>
                        setFormData((prev) => ({ ...prev, featured: false }))
                      }
                    />
                    <div className="option-content">
                      <span className="option-title">Standard (Free)</span>
                      <span className="option-description">
                        Get your job listed in our careers directory and reach
                        candidates looking for AI/ML opportunities.
                      </span>
                    </div>
                  </label>
                  <label
                    className={`listing-option featured-option ${formData.featured ? "selected" : ""}`}
                  >
                    <input
                      type="radio"
                      name="featured"
                      value="true"
                      checked={formData.featured}
                      onChange={() =>
                        setFormData((prev) => ({ ...prev, featured: true }))
                      }
                    />
                    <div className="option-content">
                      <span className="option-title">Featured ($50/month)</span>
                      <span className="option-description">
                        Get prime placement in the featured section at the top
                        for maximum visibility.
                      </span>
                    </div>
                  </label>
                </div>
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
                {isSubmitting ? "Posting..." : "Post Job"}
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

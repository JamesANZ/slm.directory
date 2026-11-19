import { useState, useEffect, useReducer } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import Header from "../../components/Header";
import { SubmitRequest } from "../../types";
import {
  editScreenView,
  initialEditScreen,
  transitionEditScreen,
} from "../../lib/state/edit-screen";

interface Project extends SubmitRequest {
  _id: string;
  createdAt: string;
}

export default function EditProject() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const { id } = router.query;
  const [screen, dispatchScreen] = useReducer(
    transitionEditScreen,
    initialEditScreen,
  );
  const { isLoading, isSubmitting, message } = editScreenView(screen);

  const [formData, setFormData] = useState<SubmitRequest>({
    userEmail: "",
    name: "",
    description: "",
    links: [{ label: "", url: "" }],
    creator: "",
    parameters: "",
    ram: "",
    diskSpace: "",
    featured: false,
  });

  // Redirect to sign in if not authenticated
  useEffect(() => {
    if (status === "unauthenticated") {
      router.push(`/auth/signin?callbackUrl=/edit-project/${id}`);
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

  // Load project data
  useEffect(() => {
    if (status === "authenticated" && id && typeof id === "string") {
      loadProject(id);
    }
  }, [status, id]);

  const loadProject = async (projectId: string) => {
    dispatchScreen({ type: "loadStart" });
    try {
      const response = await fetch(`/api/submit/${projectId}`);
      if (!response.ok) {
        if (response.status === 404) {
          dispatchScreen({ type: "loadFailure", text: "Project not found" });
          setTimeout(() => router.push("/browse"), 2000);
          return;
        } else if (response.status === 403) {
          dispatchScreen({
            type: "loadFailure",
            text: "You don't have permission to edit this project",
          });
          setTimeout(() => router.push("/browse"), 2000);
          return;
        }
        throw new Error("Failed to load project");
      }
      const project: Project = await response.json();

      // Handle backward compatibility: convert old `link` to `links` array if needed
      let links: Array<{ label: string; url: string }>;
      if (
        project.links &&
        Array.isArray(project.links) &&
        project.links.length > 0
      ) {
        links = project.links;
      } else if ((project as any).link) {
        // Old format: convert single link to links array
        links = [{ label: "View Project", url: (project as any).link }];
      } else {
        links = [{ label: "", url: "" }];
      }

      setFormData({
        userEmail: project.userEmail,
        name: project.name,
        description: project.description,
        links: links,
        creator: project.creator,
        parameters: project.parameters,
        ram: project.ram,
        diskSpace: project.diskSpace,
        featured: project.featured,
      });
      dispatchScreen({ type: "loadSuccess" });
    } catch (error: any) {
      dispatchScreen({
        type: "loadFailure",
        text: error.message || "Failed to load project. Please try again.",
      });
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
    dispatchScreen({ type: "form", event: { type: "dismiss" } });
  };

  const handleLinkChange = (
    index: number,
    field: "label" | "url",
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      links: prev.links.map((link, i) =>
        i === index ? { ...link, [field]: value } : link,
      ),
    }));
    dispatchScreen({ type: "form", event: { type: "dismiss" } });
  };

  const addLink = () => {
    if (formData.links.length < 5) {
      setFormData((prev) => ({
        ...prev,
        links: [...prev.links, { label: "", url: "" }],
      }));
    }
  };

  const removeLink = (index: number) => {
    if (formData.links.length > 1) {
      setFormData((prev) => ({
        ...prev,
        links: prev.links.filter((_, i) => i !== index),
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || typeof id !== "string") return;

    dispatchScreen({ type: "form", event: { type: "submit" } });

    try {
      const response = await fetch(`/api/submit/${id}`, {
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
          text: "Project updated successfully! Redirecting...",
        },
      });

      setTimeout(() => {
        router.push("/browse");
      }, 1500);
    } catch (error: any) {
      dispatchScreen({
        type: "form",
        event: {
          type: "announce",
          outcome: "error",
          text: error.message || "Failed to update project. Please try again.",
        },
      });
    } finally {
      dispatchScreen({ type: "form", event: { type: "finish" } });
    }
  };

  // Show loading state while checking authentication or loading project
  if (status === "loading" || isLoading) {
    return (
      <>
        <Head>
          <title>Edit Project - SLM Directory</title>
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
        <title>Edit Project - SLM Directory</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
      </Head>
      <Header />
      <div className="container">
        <div className="page-header">
          <h1>Edit Project</h1>
          <p className="tagline">Update your project listing</p>
          <nav className="main-nav">
            <Link href="/" className="nav-link">
              ← Home
            </Link>
            <Link href="/browse" className="nav-link">
              Browse Projects
            </Link>
          </nav>
        </div>

        <main>
          <form onSubmit={handleSubmit} className="submit-form">
            <div className="form-section">
              <h2>Project Information</h2>

              <div className="form-group">
                <label htmlFor="name">
                  Project Name <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  maxLength={200}
                  placeholder="e.g., TinyLlama"
                />
              </div>

              <div className="form-group">
                <label htmlFor="description">
                  Description <span className="required">*</span>
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  required
                  maxLength={2000}
                  rows={5}
                  placeholder="Describe your project in plain English. What makes it special? What use cases is it good for?"
                />
                <small className="char-count">
                  {formData.description.length}/2000 characters
                </small>
              </div>

              <div className="form-group">
                <label>
                  Links <span className="required">*</span>
                  <small
                    style={{
                      display: "block",
                      marginTop: "0.5rem",
                      fontWeight: "normal",
                      color: "#666",
                    }}
                  >
                    Add 1-5 links to your project (e.g., GitHub, HuggingFace,
                    Personal Website)
                  </small>
                </label>
                {formData.links.map((link, index) => {
                  const predefinedLabels = [
                    "GitHub",
                    "HuggingFace",
                    "Personal Website",
                    "Documentation",
                    "Demo",
                  ];
                  const isCustomLabel =
                    link.label && !predefinedLabels.includes(link.label);
                  const selectValue = isCustomLabel
                    ? "custom"
                    : link.label || "";

                  return (
                    <div
                      key={index}
                      style={{
                        display: "flex",
                        gap: "0.5rem",
                        marginBottom: "0.5rem",
                        alignItems: "flex-start",
                      }}
                    >
                      <select
                        value={selectValue}
                        onChange={(e) => {
                          const value = e.target.value;
                          if (value === "custom") {
                            // Keep current custom label or set empty
                            handleLinkChange(
                              index,
                              "label",
                              isCustomLabel ? link.label : "",
                            );
                          } else if (value === "") {
                            handleLinkChange(index, "label", "");
                          } else {
                            handleLinkChange(index, "label", value);
                          }
                        }}
                        required
                        style={{ flex: "0 0 180px" }}
                      >
                        <option value="">Select label...</option>
                        <option value="GitHub">GitHub</option>
                        <option value="HuggingFace">HuggingFace</option>
                        <option value="Personal Website">
                          Personal Website
                        </option>
                        <option value="Documentation">Documentation</option>
                        <option value="Demo">Demo</option>
                        <option value="custom">Custom...</option>
                      </select>
                      {selectValue === "custom" || selectValue === "" ? (
                        <input
                          type="text"
                          placeholder="Custom label..."
                          value={link.label}
                          onChange={(e) =>
                            handleLinkChange(index, "label", e.target.value)
                          }
                          required
                          style={{ flex: "0 0 150px" }}
                        />
                      ) : null}
                      <input
                        type="url"
                        placeholder="https://example.com/..."
                        value={link.url}
                        onChange={(e) =>
                          handleLinkChange(index, "url", e.target.value)
                        }
                        required
                        style={{ flex: "1" }}
                      />
                      {formData.links.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeLink(index)}
                          style={{
                            padding: "0.5rem 1rem",
                            backgroundColor: "#dc3545",
                            color: "white",
                            border: "none",
                            borderRadius: "4px",
                            cursor: "pointer",
                          }}
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  );
                })}
                {formData.links.length < 5 && (
                  <button
                    type="button"
                    onClick={addLink}
                    style={{
                      marginTop: "0.5rem",
                      padding: "0.5rem 1rem",
                      backgroundColor: "#28a745",
                      color: "white",
                      border: "none",
                      borderRadius: "4px",
                      cursor: "pointer",
                    }}
                  >
                    + Add Link
                  </button>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="creator">
                  Creator/Company <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="creator"
                  name="creator"
                  value={formData.creator}
                  onChange={handleChange}
                  required
                  maxLength={200}
                  placeholder="e.g., TinyLlama Team"
                />
              </div>
            </div>

            <div className="form-section">
              <h2>Technical Specifications</h2>

              <div className="form-group">
                <label htmlFor="parameters">
                  Parameters <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="parameters"
                  name="parameters"
                  value={formData.parameters}
                  onChange={handleChange}
                  required
                  maxLength={50}
                  placeholder="e.g., 1.1B, 7B, 3.8B"
                />
              </div>

              <div className="form-group">
                <label htmlFor="ram">
                  RAM Requirements <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="ram"
                  name="ram"
                  value={formData.ram}
                  onChange={handleChange}
                  required
                  maxLength={200}
                  placeholder="e.g., 2.3 GB (FP16), 1.1 GB (INT8), 600 MB (INT4)"
                />
              </div>

              <div className="form-group">
                <label htmlFor="diskSpace">
                  Disk Space Requirements <span className="required">*</span>
                </label>
                <input
                  type="text"
                  id="diskSpace"
                  name="diskSpace"
                  value={formData.diskSpace}
                  onChange={handleChange}
                  required
                  maxLength={200}
                  placeholder="e.g., 2.3 GB (FP16), 0.64 GB (4-bit quantized)"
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
                {isSubmitting ? "Updating..." : "Update Project"}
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

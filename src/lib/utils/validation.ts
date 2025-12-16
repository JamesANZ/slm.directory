import { SubmitRequest } from "../../types";

// Sanitize string input to prevent XSS
const sanitizeString = (str: string): string => {
  return str
    .trim()
    .replace(/[<>]/g, "") // Remove potential HTML tags
    .replace(/javascript:/gi, "") // Remove javascript: protocol
    .replace(/on\w+=/gi, ""); // Remove event handlers
};

export const validateSubmission = (
  data: Partial<SubmitRequest>,
): { valid: boolean; errors: string[] } => {
  const errors: string[] = [];

  // Email validation
  if (!data.userEmail || typeof data.userEmail !== "string") {
    errors.push("Valid email address is required");
  } else {
    const email = data.userEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push("Valid email address is required");
    }
    if (email.length > 254) {
      errors.push("Email address is too long");
    }
  }

  // Name validation
  if (!data.name || typeof data.name !== "string") {
    errors.push("Project name is required");
  } else {
    const name = sanitizeString(data.name);
    if (name.length === 0) {
      errors.push("Project name is required");
    } else if (name.length > 200) {
      errors.push("Project name must be 200 characters or less");
    }
  }

  // Description validation
  if (!data.description || typeof data.description !== "string") {
    errors.push("Description is required");
  } else {
    const description = sanitizeString(data.description);
    if (description.length === 0) {
      errors.push("Description is required");
    } else if (description.length > 2000) {
      errors.push("Description must be 2000 characters or less");
    }
  }

  // Link validation
  if (!data.link || typeof data.link !== "string") {
    errors.push("Valid URL is required");
  } else {
    const link = data.link.trim();
    try {
      const url = new URL(link);
      if (!["http:", "https:"].includes(url.protocol)) {
        errors.push("URL must use http or https protocol");
      }
      if (url.hostname.length === 0) {
        errors.push("Valid URL is required");
      }
    } catch {
      errors.push("Valid URL is required");
    }
  }

  // Creator validation
  if (!data.creator || typeof data.creator !== "string") {
    errors.push("Creator/Company name is required");
  } else {
    const creator = sanitizeString(data.creator);
    if (creator.length === 0) {
      errors.push("Creator/Company name is required");
    } else if (creator.length > 200) {
      errors.push("Creator/Company name must be 200 characters or less");
    }
  }

  // Parameters validation
  if (!data.parameters || typeof data.parameters !== "string") {
    errors.push("Parameters is required");
  } else {
    const parameters = sanitizeString(data.parameters);
    if (parameters.length === 0) {
      errors.push("Parameters is required");
    } else if (parameters.length > 50) {
      errors.push("Parameters must be 50 characters or less");
    }
  }

  // RAM validation
  if (!data.ram || typeof data.ram !== "string") {
    errors.push("RAM requirements are required");
  } else {
    const ram = sanitizeString(data.ram);
    if (ram.length === 0) {
      errors.push("RAM requirements are required");
    } else if (ram.length > 200) {
      errors.push("RAM requirements must be 200 characters or less");
    }
  }

  // Disk space validation
  if (!data.diskSpace || typeof data.diskSpace !== "string") {
    errors.push("Disk space requirements are required");
  } else {
    const diskSpace = sanitizeString(data.diskSpace);
    if (diskSpace.length === 0) {
      errors.push("Disk space requirements are required");
    } else if (diskSpace.length > 200) {
      errors.push("Disk space requirements must be 200 characters or less");
    }
  }

  // Featured validation
  if (typeof data.featured !== "boolean") {
    errors.push("Featured status must be a boolean");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

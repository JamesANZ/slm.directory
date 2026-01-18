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

  // Links validation
  if (!data.links || !Array.isArray(data.links)) {
    errors.push("At least one link is required");
  } else {
    if (data.links.length === 0) {
      errors.push("At least one link is required");
    } else if (data.links.length > 5) {
      errors.push("Maximum 5 links allowed");
    } else {
      data.links.forEach((linkItem: any, index: number) => {
        // Label validation
        if (!linkItem.label || typeof linkItem.label !== "string") {
          errors.push(`Link ${index + 1}: Label is required`);
        } else {
          const label = sanitizeString(linkItem.label);
          if (label.length === 0) {
            errors.push(`Link ${index + 1}: Label cannot be empty`);
          } else if (label.length > 50) {
            errors.push(
              `Link ${index + 1}: Label must be 50 characters or less`,
            );
          }
        }

        // URL validation
        if (!linkItem.url || typeof linkItem.url !== "string") {
          errors.push(`Link ${index + 1}: Valid URL is required`);
        } else {
          const url = linkItem.url.trim();
          try {
            const urlObj = new URL(url);
            if (!["http:", "https:"].includes(urlObj.protocol)) {
              errors.push(
                `Link ${index + 1}: URL must use http or https protocol`,
              );
            }
            if (urlObj.hostname.length === 0) {
              errors.push(`Link ${index + 1}: Valid URL is required`);
            }
          } catch {
            errors.push(`Link ${index + 1}: Valid URL is required`);
          }
        }
      });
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

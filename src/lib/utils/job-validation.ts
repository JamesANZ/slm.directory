import { PostJobRequest } from "../../types";

// Sanitize string input to prevent XSS
const sanitizeString = (str: string): string => {
  return str
    .trim()
    .replace(/[<>]/g, "") // Remove potential HTML tags
    .replace(/javascript:/gi, "") // Remove javascript: protocol
    .replace(/on\w+=/gi, ""); // Remove event handlers
};

// Check if job is related to AI/SLM
const isAIRelevant = (text: string): boolean => {
  const aiKeywords = [
    "ai",
    "artificial intelligence",
    "machine learning",
    "ml",
    "language model",
    "llm",
    "slm",
    "small language model",
    "nlp",
    "natural language processing",
    "deep learning",
    "neural network",
    "transformer",
    "gpt",
    "bert",
    "openai",
    "anthropic",
    "claude",
    "chatbot",
    "generative ai",
    "gen ai",
    "computer vision",
    "cv",
    "data science",
    "data scientist",
    "ml engineer",
    "ai engineer",
    "prompt engineering",
    "fine-tuning",
    "model training",
    "model deployment",
    "mlops",
    "ai research",
    "research scientist",
  ];

  const lowerText = text.toLowerCase();
  return aiKeywords.some((keyword) => lowerText.includes(keyword));
};

export const validateJob = (
  data: Partial<PostJobRequest>,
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

  // Job title validation
  if (!data.jobTitle || typeof data.jobTitle !== "string") {
    errors.push("Job title is required");
  } else {
    const title = sanitizeString(data.jobTitle);
    if (title.length === 0) {
      errors.push("Job title is required");
    } else if (title.length > 200) {
      errors.push("Job title must be 200 characters or less");
    }
  }

  // Company name validation
  if (!data.companyName || typeof data.companyName !== "string") {
    errors.push("Company name is required");
  } else {
    const company = sanitizeString(data.companyName);
    if (company.length === 0) {
      errors.push("Company name is required");
    } else if (company.length > 200) {
      errors.push("Company name must be 200 characters or less");
    }
  }

  // Location validation
  if (!data.location || typeof data.location !== "string") {
    errors.push("Location is required");
  } else {
    const location = sanitizeString(data.location);
    if (location.length === 0) {
      errors.push("Location is required");
    } else if (location.length > 200) {
      errors.push("Location must be 200 characters or less");
    }
  }

  // Job type validation
  if (!data.jobType || typeof data.jobType !== "string") {
    errors.push("Job type is required");
  } else {
    const validJobTypes = [
      "Full-time",
      "Part-time",
      "Contract",
      "Internship",
      "Other",
    ];
    if (!validJobTypes.includes(data.jobType)) {
      errors.push(`Job type must be one of: ${validJobTypes.join(", ")}`);
    }
  }

  // Description validation
  if (!data.description || typeof data.description !== "string") {
    errors.push("Description is required");
  } else {
    const description = sanitizeString(data.description);
    if (description.length === 0) {
      errors.push("Description is required");
    } else if (description.length > 5000) {
      errors.push("Description must be 5000 characters or less");
    } else {
      // Check AI/SLM relevance
      if (!isAIRelevant(description)) {
        errors.push(
          "Job description must be related to AI, machine learning, or language models. Please include relevant keywords in your description.",
        );
      }
    }
  }

  // Requirements validation (optional)
  if (data.requirements && typeof data.requirements === "string") {
    const requirements = sanitizeString(data.requirements);
    if (requirements.length > 2000) {
      errors.push("Requirements must be 2000 characters or less");
    }
  }

  // Application link validation
  if (!data.applicationLink || typeof data.applicationLink !== "string") {
    errors.push("Application link or email is required");
  } else {
    const link = data.applicationLink.trim();
    // Check if it's a valid URL
    const isUrl = /^https?:\/\/.+/.test(link);
    // Check if it's a valid email
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(link);
    if (!isUrl && !isEmail) {
      errors.push(
        "Application link must be a valid URL (starting with http:// or https://) or a valid email address",
      );
    }
  }

  // Salary range validation (optional)
  if (data.salaryRange && typeof data.salaryRange === "string") {
    const salary = sanitizeString(data.salaryRange);
    if (salary.length > 100) {
      errors.push("Salary range must be 100 characters or less");
    }
  }

  // Experience level validation (optional)
  if (data.experienceLevel && typeof data.experienceLevel !== "string") {
    errors.push("Experience level must be a string");
  } else if (data.experienceLevel) {
    const validLevels = ["Entry", "Mid", "Senior", "Executive"];
    if (!validLevels.includes(data.experienceLevel)) {
      errors.push(`Experience level must be one of: ${validLevels.join(", ")}`);
    }
  }

  // Category validation (optional)
  if (data.category && typeof data.category === "string") {
    const category = sanitizeString(data.category);
    if (category.length > 100) {
      errors.push("Category must be 100 characters or less");
    }
  }

  // Featured validation
  if (typeof data.featured !== "boolean") {
    errors.push("Featured status must be a boolean");
  }

  // Additional AI relevance check on requirements if provided
  if (data.requirements && typeof data.requirements === "string") {
    const requirements = sanitizeString(data.requirements);
    if (requirements.length > 0 && !isAIRelevant(requirements)) {
      // Only warn if description also doesn't have AI keywords
      // (we already checked description above)
      // This is a soft check - requirements can supplement description
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  };
};

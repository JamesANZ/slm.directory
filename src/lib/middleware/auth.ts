import { NextApiRequest, NextApiResponse } from "next";

export const adminAuth = (
  req: NextApiRequest,
  res: NextApiResponse,
  next: () => void | Promise<void>,
) => {
  const authHeader = req.headers.authorization;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminPassword) {
    res.status(500).json({ error: "Admin authentication not configured" });
    return;
  }

  if (!authHeader || authHeader !== `Bearer ${adminPassword}`) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  next();
};

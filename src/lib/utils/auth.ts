import { getServerSession } from "next-auth/next";
import { authOptions } from "../../pages/api/auth/[...nextauth]";
import { NextApiRequest, NextApiResponse } from "next";

export async function getSession(req: NextApiRequest, res: NextApiResponse) {
  return await getServerSession(req, res, authOptions);
}

export async function requireAuth(
  req: NextApiRequest,
  res: NextApiResponse,
): Promise<boolean> {
  const session = await getSession(req, res);
  if (!session || !session.user) {
    res.status(401).json({ error: "Authentication required" });
    return false;
  }
  return true;
}

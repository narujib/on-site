import jwt from "jsonwebtoken";
import { UnauthorizedError } from "./errors";

const JWT_SECRET = process.env.JWT_SECRET!;

interface TokenPayload {
  userId: string;
  role: string;
}

export function generateToken(user: { id: string; role: string }): string {
  const payload: TokenPayload = {
    userId: user.id,
    role: user.role,
  };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "1d" });
}

export function verifyToken(token: string): TokenPayload {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch {
    throw new UnauthorizedError("Invalid or expired token");
  }
}

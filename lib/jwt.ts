import { SignJWT, jwtVerify } from "jose";
import { UnauthorizedError } from "./errors";

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "super-secret-jwt-key-change-in-production"
);

interface TokenPayload {
  userId: string;
  role: string;
}

export async function generateToken(user: {
  id: string;
  role: string;
}): Promise<string> {
  return new SignJWT({ userId: user.id, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("1d")
    .setIssuedAt()
    .sign(JWT_SECRET);
}

export async function verifyToken(token: string): Promise<TokenPayload> {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as TokenPayload;
  } catch {
    throw new UnauthorizedError("Invalid or expired token");
  }
}

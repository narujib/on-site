import { NextRequest } from "next/server";
import { AppError, UnauthorizedError } from "./errors";
import { errorResponse } from "./api-response";
import { verifyToken } from "./jwt";

type RouteHandler = (
  req: NextRequest,
  context: { params: Promise<Record<string, string>> }
) => Promise<Response>;

export function withErrorHandler(handler: RouteHandler): RouteHandler {
  return async (req, context) => {
    try {
      return await handler(req, context);
    } catch (error) {
      if (error instanceof AppError) {
        return errorResponse(error.message, error.statusCode);
      }
      console.error("Unhandled error:", error);
      return errorResponse("Internal server error", 500);
    }
  };
}

export function getUserFromRequest(req: NextRequest) {
  // Primary: read from middleware-injected headers
  const userId = req.headers.get("x-user-id");
  const role = req.headers.get("x-user-role");

  if (userId && role) {
    return { userId, role };
  }

  // Fallback: parse Authorization header directly
  const authHeader = req.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new UnauthorizedError("Missing or invalid authorization header");
  }

  const token = authHeader.split(" ")[1];
  return verifyToken(token);
}

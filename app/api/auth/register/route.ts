import { NextRequest } from "next/server";
import { registerUser } from "@/services/auth.service";
import { withErrorHandler } from "@/lib/route-handler";
import { successResponse } from "@/lib/api-response";

export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await req.json();
  const user = await registerUser(body);
  return successResponse(user, 201);
});

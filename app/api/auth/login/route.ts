import { NextRequest } from "next/server";
import { loginUser } from "@/services/auth.service";
import { withErrorHandler } from "@/lib/route-handler";
import { successResponse } from "@/lib/api-response";

export const POST = withErrorHandler(async (req: NextRequest) => {
  const body = await req.json();
  const result = await loginUser(body);
  return successResponse(result);
});

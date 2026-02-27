import { NextRequest } from "next/server";
import { withErrorHandler, getUserFromRequest } from "@/lib/route-handler";
import { successResponse } from "@/lib/api-response";
import { createOrder, getOrders } from "@/services/order.service";

export const POST = withErrorHandler(async (req: NextRequest) => {
  const user = await getUserFromRequest(req);
  const body = await req.json();
  const order = await createOrder(user, body);
  return successResponse(order, 201);
});

export const GET = withErrorHandler(async (req: NextRequest) => {
  const user = await getUserFromRequest(req);
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "10");

  const result = await getOrders(user, page, limit);
  return successResponse(result);
});

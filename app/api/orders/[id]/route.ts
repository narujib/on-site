import { NextRequest } from "next/server";
import { withErrorHandler, getUserFromRequest } from "@/lib/route-handler";
import { successResponse } from "@/lib/api-response";
import {
  getOrderById,
  updateOrder,
  deleteOrder,
} from "@/services/order.service";

export const GET = withErrorHandler(async (req: NextRequest, context) => {
  const user = await getUserFromRequest(req);
  const { id } = await context.params;
  const order = await getOrderById(user, id);
  return successResponse(order);
});

export const PUT = withErrorHandler(async (req: NextRequest, context) => {
  const user = await getUserFromRequest(req);
  const { id } = await context.params;
  const body = await req.json();
  const order = await updateOrder(user, id, body);
  return successResponse(order);
});

export const DELETE = withErrorHandler(async (req: NextRequest, context) => {
  const user = await getUserFromRequest(req);
  const { id } = await context.params;
  const result = await deleteOrder(user, id);
  return successResponse(result);
});

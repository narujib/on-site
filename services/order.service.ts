import { prisma } from "@/lib/prisma";
import {
  ValidationError,
  NotFoundError,
  ForbiddenError,
} from "@/lib/errors";
import {
  createOrderSchema,
  updateOrderSchema,
  CreateOrderInput,
  UpdateOrderInput,
} from "@/validations/order.schema";
import { canView, canUpdate, canDelete } from "@/policies/order.policy";

interface AuthUser {
  userId: string;
  role: string;
}

export async function createOrder(user: AuthUser, data: CreateOrderInput) {
  const parsed = createOrderSchema.safeParse(data);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0].message);
  }

  const totalPrice = parsed.data.quantity * parsed.data.price;

  const order = await prisma.$transaction(async (tx) => {
    return tx.order.create({
      data: {
        productName: parsed.data.product_name,
        quantity: parsed.data.quantity,
        price: parsed.data.price,
        totalPrice,
        status: "PENDING",
        userId: user.userId,
      },
    });
  });

  return order;
}

export async function getOrders(
  user: AuthUser,
  page: number = 1,
  limit: number = 10
) {
  const skip = (page - 1) * limit;

  const where = user.role === "ADMIN" ? {} : { userId: user.userId };

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
    prisma.order.count({ where }),
  ]);

  return {
    orders,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getOrderById(user: AuthUser, orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
  });

  if (!order) {
    throw new NotFoundError("Order not found");
  }

  if (!canView(user, order)) {
    throw new ForbiddenError("You do not have permission to view this order");
  }

  return order;
}

export async function updateOrder(
  user: AuthUser,
  orderId: string,
  data: UpdateOrderInput
) {
  const parsed = updateOrderSchema.safeParse(data);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0].message);
  }

  const order = await prisma.order.findUnique({
    where: { id: orderId },
  });

  if (!order) {
    throw new NotFoundError("Order not found");
  }

  if (!canUpdate(user, order)) {
    throw new ForbiddenError(
      "You do not have permission to update this order"
    );
  }

  if (order.status === "CANCELLED" && parsed.data.status === "PAID") {
    throw new ValidationError("Invalid status transition: cancelled to paid");
  }

  const newQuantity = parsed.data.quantity ?? order.quantity;
  const newPrice = parsed.data.price ?? order.price;
  const newTotalPrice = newQuantity * newPrice;

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: {
      ...(parsed.data.product_name && { productName: parsed.data.product_name }),
      ...(parsed.data.quantity !== undefined && { quantity: parsed.data.quantity }),
      ...(parsed.data.price !== undefined && { price: parsed.data.price }),
      ...(parsed.data.status && { status: parsed.data.status }),
      totalPrice: newTotalPrice,
    },
  });

  return updated;
}

export async function deleteOrder(user: AuthUser, orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
  });

  if (!order) {
    throw new NotFoundError("Order not found");
  }

  if (!canDelete(user, order)) {
    throw new ForbiddenError(
      "You do not have permission to delete this order"
    );
  }

  await prisma.order.delete({
    where: { id: orderId },
  });

  return { message: "Order deleted successfully" };
}

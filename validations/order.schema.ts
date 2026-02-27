import { z } from "zod";

export const createOrderSchema = z.object({
  product_name: z.string().min(1, "Product name is required"),
  quantity: z.number().int().min(1, "Quantity must be at least 1"),
  price: z.number().min(1, "Price must be at least 1"),
});

export const updateOrderSchema = z.object({
  product_name: z.string().min(1).optional(),
  quantity: z.number().int().min(1, "Quantity must be at least 1").optional(),
  price: z.number().min(1, "Price must be at least 1").optional(),
  status: z.enum(["PENDING", "PAID", "CANCELLED"]).optional(),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;

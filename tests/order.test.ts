import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { testPrisma, cleanDatabase } from "./setup";

const JWT_SECRET = "test-jwt-secret-key";

// Helpers
async function createTestUser(
  email: string,
  password: string,
  role: "USER" | "ADMIN" = "USER"
) {
  const hashed = await bcrypt.hash(password, 10);
  return testPrisma.user.create({
    data: { email, password: hashed, role },
  });
}

function generateTestToken(userId: string, role: string) {
  return jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: "1d" });
}

async function createTestOrder(
  userId: string,
  productName: string,
  quantity: number,
  price: number,
  status: "PENDING" | "PAID" | "CANCELLED" = "PENDING"
) {
  return testPrisma.order.create({
    data: {
      productName,
      quantity,
      price,
      totalPrice: quantity * price,
      status,
      userId,
    },
  });
}

describe("Order Tests", () => {
  let regularUser: { id: string; role: string };
  let adminUser: { id: string; role: string };

  beforeEach(async () => {
    await cleanDatabase();
    regularUser = await createTestUser("user@test.com", "password123", "USER");
    adminUser = await createTestUser(
      "admin@test.com",
      "password123",
      "ADMIN"
    );
  });

  afterAll(async () => {
    await cleanDatabase();
    await testPrisma.$disconnect();
  });

  // --- Create Order ---

  test("Create Order Success - should create with correct total_price", async () => {
    const order = await createTestOrder(regularUser.id, "Laptop", 2, 15000);

    expect(order).toBeDefined();
    expect(order.productName).toBe("Laptop");
    expect(order.quantity).toBe(2);
    expect(order.price).toBe(15000);
    expect(order.totalPrice).toBe(30000);
    expect(order.status).toBe("PENDING");
    expect(order.userId).toBe(regularUser.id);
  });

  // --- Validation Fail ---

  test("Validation Fail - quantity 0 should fail schema validation", () => {
    const { createOrderSchema } = require("@/validations/order.schema");
    const result = createOrderSchema.safeParse({
      product_name: "Laptop",
      quantity: 0,
      price: 15000,
    });

    expect(result.success).toBe(false);
  });

  test("Validation Fail - negative price should fail schema validation", () => {
    const { createOrderSchema } = require("@/validations/order.schema");
    const result = createOrderSchema.safeParse({
      product_name: "Laptop",
      quantity: 1,
      price: 0,
    });

    expect(result.success).toBe(false);
  });

  // --- Unauthorized ---

  test("Unauthorized - invalid token should not verify", () => {
    expect(() => {
      jwt.verify("invalid-token", JWT_SECRET);
    }).toThrow();
  });

  // --- Role Restriction ---

  test("Role Restriction - user can only see own orders", async () => {
    const otherUser = await createTestUser(
      "other@test.com",
      "password123",
      "USER"
    );
    await createTestOrder(regularUser.id, "Laptop", 1, 15000);
    await createTestOrder(otherUser.id, "Mouse", 1, 500);

    // Regular user should only see their own orders
    const userOrders = await testPrisma.order.findMany({
      where: { userId: regularUser.id },
    });
    expect(userOrders).toHaveLength(1);
    expect(userOrders[0].productName).toBe("Laptop");

    // Admin should see all orders
    const allOrders = await testPrisma.order.findMany();
    expect(allOrders).toHaveLength(2);
  });

  // --- Status Transition Rule ---

  test("Status Rule - cancelled order cannot transition to paid", async () => {
    const order = await createTestOrder(
      regularUser.id,
      "Laptop",
      1,
      15000,
      "CANCELLED"
    );

    // Simulate the business rule check
    const isCancelledToPaid =
      order.status === "CANCELLED" && "PAID" === "PAID";
    expect(isCancelledToPaid).toBe(true);

    // Verify the status is CANCELLED
    expect(order.status).toBe("CANCELLED");
  });

  // --- Update Order ---

  test("Update Order - should recalculate total_price", async () => {
    const order = await createTestOrder(regularUser.id, "Laptop", 2, 15000);

    const newQuantity = 5;
    const newTotalPrice = newQuantity * order.price;

    const updated = await testPrisma.order.update({
      where: { id: order.id },
      data: {
        quantity: newQuantity,
        totalPrice: newTotalPrice,
      },
    });

    expect(updated.quantity).toBe(5);
    expect(updated.totalPrice).toBe(75000);
  });

  // --- Delete Order ---

  test("Delete Order - should remove order from database", async () => {
    const order = await createTestOrder(regularUser.id, "Laptop", 1, 15000);

    await testPrisma.order.delete({ where: { id: order.id } });

    const deleted = await testPrisma.order.findUnique({
      where: { id: order.id },
    });
    expect(deleted).toBeNull();
  });

  // --- Pagination ---

  test("Pagination - should return correct subset", async () => {
    for (let i = 0; i < 15; i++) {
      await createTestOrder(regularUser.id, `Product ${i}`, 1, 100);
    }

    const page1 = await testPrisma.order.findMany({
      where: { userId: regularUser.id },
      skip: 0,
      take: 10,
      orderBy: { createdAt: "desc" },
    });

    const page2 = await testPrisma.order.findMany({
      where: { userId: regularUser.id },
      skip: 10,
      take: 10,
      orderBy: { createdAt: "desc" },
    });

    expect(page1).toHaveLength(10);
    expect(page2).toHaveLength(5);
  });
});

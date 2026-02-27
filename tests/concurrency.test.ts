import bcrypt from "bcryptjs";
import { testPrisma, cleanDatabase } from "./setup";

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

describe("Concurrency Tests", () => {
  let user: { id: string };

  beforeEach(async () => {
    await cleanDatabase();
    user = await createTestUser("concurrent@test.com", "password123");
  });

  afterAll(async () => {
    await cleanDatabase();
    await testPrisma.$disconnect();
  });

  test("Multiple Concurrent Order Creation - 5 parallel requests", async () => {
    const initialCount = await testPrisma.order.count();

    // Create 5 orders concurrently
    const orderPromises = Array.from({ length: 5 }, (_, i) =>
      testPrisma.order.create({
        data: {
          productName: `Product ${i + 1}`,
          quantity: i + 1,
          price: 1000,
          totalPrice: (i + 1) * 1000,
          status: "PENDING",
          userId: user.id,
        },
      })
    );

    const results = await Promise.all(orderPromises);

    // Assert all 5 succeeded
    expect(results).toHaveLength(5);

    // Assert each total_price is correct
    results.forEach((order, i) => {
      expect(order.totalPrice).toBe((i + 1) * 1000);
      expect(order.quantity).toBe(i + 1);
      expect(order.price).toBe(1000);
      expect(order.status).toBe("PENDING");
    });

    // Assert total row count increased by 5
    const finalCount = await testPrisma.order.count();
    expect(finalCount).toBe(initialCount + 5);

    // Verify no duplicates (all IDs should be unique)
    const ids = results.map((r) => r.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(5);
  });
});

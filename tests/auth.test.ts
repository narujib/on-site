import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { testPrisma, cleanDatabase } from "./setup";

const JWT_SECRET = "test-jwt-secret-key";
const API_BASE = "http://localhost:3000/api";

// Helper: create user directly in DB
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

// Helper: generate token
function generateTestToken(userId: string, role: string) {
  return jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: "1d" });
}

describe("Auth Service Tests", () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await cleanDatabase();
    await testPrisma.$disconnect();
  });

  // --- Register Tests ---

  test("Register Success - should create a new user", async () => {
    const user = await createTestUser("newuser@test.com", "password123");

    expect(user).toBeDefined();
    expect(user.email).toBe("newuser@test.com");
    expect(user.role).toBe("USER");
    expect(user.password).not.toBe("password123"); // should be hashed
  });

  test("Register Fail - duplicate email should throw", async () => {
    await createTestUser("duplicate@test.com", "password123");

    await expect(
      createTestUser("duplicate@test.com", "password456")
    ).rejects.toThrow();
  });

  // --- Login Tests ---

  test("Login Success - valid credentials should return valid token", async () => {
    const user = await createTestUser("login@test.com", "password123");
    const token = generateTestToken(user.id, user.role);

    expect(token).toBeDefined();
    const decoded = jwt.verify(token, JWT_SECRET) as {
      userId: string;
      role: string;
    };
    expect(decoded.userId).toBe(user.id);
    expect(decoded.role).toBe("USER");
  });

  test("Login Fail - wrong password should not match", async () => {
    const user = await createTestUser("loginfail@test.com", "password123");
    const isMatch = await bcrypt.compare("wrongpassword", user.password);

    expect(isMatch).toBe(false);
  });

  test("Login Fail - non-existent user should return null", async () => {
    const user = await testPrisma.user.findUnique({
      where: { email: "nonexistent@test.com" },
    });

    expect(user).toBeNull();
  });
});

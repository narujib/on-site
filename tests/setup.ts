import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// Use test database
const DATABASE_URL =
  process.env.DATABASE_URL ||
  "postgresql://postgres:root@localhost:5432/oms_test_db?schema=public";

const adapter = new PrismaPg({ connectionString: DATABASE_URL });
export const testPrisma = new PrismaClient({ adapter });

export async function cleanDatabase() {
  await testPrisma.order.deleteMany();
  await testPrisma.user.deleteMany();
}

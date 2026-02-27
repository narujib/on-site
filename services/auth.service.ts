import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { generateToken } from "@/lib/jwt";
import { UnauthorizedError, ValidationError } from "@/lib/errors";
import {
  registerSchema,
  loginSchema,
  RegisterInput,
  LoginInput,
} from "@/validations/auth.schema";

export async function registerUser(data: RegisterInput) {
  const parsed = registerSchema.safeParse(data);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0].message);
  }

  const existing = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });

  if (existing) {
    throw new ValidationError("Email already used");
  }

  const hashedPassword = await bcrypt.hash(parsed.data.password, 10);

  const user = await prisma.user.create({
    data: {
      email: parsed.data.email,
      password: hashedPassword,
      role: "USER",
    },
  });

  return {
    id: user.id,
    email: user.email,
    role: user.role,
  };
}

export async function loginUser(data: LoginInput) {
  const parsed = loginSchema.safeParse(data);
  if (!parsed.success) {
    throw new ValidationError(parsed.error.issues[0].message);
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });

  if (!user) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const isMatch = await bcrypt.compare(parsed.data.password, user.password);
  if (!isMatch) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const token = await generateToken(user);

  return { token };
}

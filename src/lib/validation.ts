import { z } from "zod";

// Log in with either your email or your username
export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Enter your email or username"),
  password: z.string().min(1, "Enter your password"),
});

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username needs at least 3 characters")
    .max(20, "Username can be at most 20 characters")
    .regex(/^[a-z0-9_]+$/, "Use only letters, numbers and underscores"),
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email")),
  password: z
    .string()
    .min(8, "Password needs at least 8 characters")
    // bcrypt ignores anything past 72 bytes, so don't allow longer
    .max(72, "Password can be at most 72 characters"),
});

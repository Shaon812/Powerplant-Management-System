import { z } from 'zod';

export const passwordSchema = z
  .string()
  .min(12, 'Password must be at least 12 characters')
  .max(128)
  .regex(/[A-Z]/, 'Password must contain an uppercase letter')
  .regex(/[a-z]/, 'Password must contain a lowercase letter')
  .regex(/[0-9]/, 'Password must contain a number')
  .regex(/[^A-Za-z0-9]/, 'Password must contain a special character');

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(128),
});

export const firebaseSchema = z.object({
  idToken: z.string().min(20),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema,
});

export const sessionIdSchema = z.object({
  id: z.string().uuid(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type FirebaseInput = z.infer<typeof firebaseSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

import { z } from 'zod';
import { emailField, studentCodeField, visibleText } from './common.js';

export const registerSchema = z.object({
  fullName: visibleText(2, 'Enter your full name.').max(80),
  email: emailField,
  studentCode: studentCodeField,
  // bcrypt ignores everything past 72 bytes, so multibyte passwords are measured in bytes.
  password: z
    .string()
    .refine((p) => p.trim().length >= 8, 'Password must be at least 8 characters, not counting spaces at the ends.')
    .refine((p) => Buffer.byteLength(p, 'utf8') <= 72, 'Password is too long (72 bytes maximum).'),
});

export const googleSchema = z.object({
  credential: z.string().min(1, 'Google credential is required.'),
  // Sent on a second attempt, when the API asked for one of them.
  password: z.string().min(1).optional(),
  studentCode: studentCodeField.optional(),
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Enter your password.'),
});

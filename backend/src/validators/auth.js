import { z } from 'zod';
import { emailField, studentCodeField } from './common.js';

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name.').max(80),
  email: emailField,
  studentCode: studentCodeField,
  password: z.string().min(8, 'Password must be at least 8 characters.').max(72),
});

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Enter your password.'),
});

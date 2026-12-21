import { z } from 'zod';

export const emailField = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.'));

export const studentCodeField = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{3,20}$/, 'Student ID must be 3–20 letters, digits or dashes.');

export const uuidField = z.uuid('Invalid identifier.').transform((id) => id.toLowerCase());

export const idParams = z.object({ id: uuidField });

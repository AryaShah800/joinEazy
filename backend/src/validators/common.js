import { z } from 'zod';

// Fallbacks for rules without their own message; Zod's defaults read like type errors.
z.config({
  customError: (issue) => {
    if (issue.code === 'invalid_type') return issue.input === undefined ? 'This field is required.' : 'This value isn’t valid.';
    if (issue.code === 'invalid_value') return 'Choose one of the available options.';
    if (issue.code === 'too_big' && issue.origin === 'string') return `Use at most ${issue.maximum} characters.`;
    if (issue.code === 'too_big' && issue.origin === 'array') return `Choose at most ${issue.maximum}.`;
    return undefined;
  },
});

/** Trimmed text with at least `min` characters a person can see; zero-width ones don't count. */
export const visibleText = (min, message) =>
  z.string().trim().refine((text) => (text.match(/[^\p{C}\p{Z}]/gu) ?? []).length >= min, message);

export const emailField = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.'));

export const studentCodeField = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9-]{3,20}$/, 'Student ID must be 3–20 letters, digits or dashes.');

export const uuidField = z.uuid('Invalid identifier.').transform((id) => id.toLowerCase());

export const idParams = z.object({ id: uuidField });

import { z } from 'zod';
import { uuidField, visibleText } from './common.js';

export const courseParams = z.object({ courseId: uuidField });

export const createCourseSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{2,12}$/, 'Course code must be 2–12 letters, digits or dashes.'),
  title: visibleText(3, 'Title must be at least 3 characters.').max(120),
  description: z.string().trim().max(500, 'Description can be at most 500 characters.').default(''),
});

import { z } from 'zod';
import { uuidField, visibleText } from './common.js';

export const createGroupSchema = z.object({
  name: visibleText(2, 'Group name must be at least 2 characters.').max(60),
});

export const addMemberSchema = z.object({
  identifier: z.string().trim().min(1, 'Enter a student email or ID.').max(254),
});

export const groupParams = z.object({ groupId: uuidField });

export const memberParams = z.object({ groupId: uuidField, userId: uuidField });

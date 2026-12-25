import { z } from 'zod';
import { uuidField, visibleText } from './common.js';

const ONEDRIVE_HOSTS = ['1drv.ms', 'onedrive.live.com', 'onedrive.com'];

function isOneDriveUrl(url) {
  const { protocol, hostname } = new URL(url);
  return protocol === 'https:' && (ONEDRIVE_HOSTS.includes(hostname) || hostname.endsWith('.sharepoint.com'));
}

// Rules for new values. An edit may resend a value saved earlier, such as a deadline that has since passed.
export const newValueErrors = ({ dueDate, onedriveUrl }) => ({
  ...(dueDate && Date.parse(dueDate) <= Date.now() && { dueDate: ['Pick a date and time in the future.'] }),
  ...(onedriveUrl && !isOneDriveUrl(onedriveUrl) && { onedriveUrl: ['Use a OneDrive or SharePoint link.'] }),
});

const fields = {
  title: visibleText(3, 'Title must be at least 3 characters.').max(120),
  description: visibleText(1, 'Add a description.').max(2000),
  onedriveUrl: z
    .string()
    .trim()
    .max(2048)
    .pipe(z.url('Enter a valid link.'))
    .refine((url) => url.startsWith('https://'), 'The OneDrive link must start with https://'),
  dueDate: z.iso.datetime({ offset: true, message: 'Due date must be an ISO date-time with a time-zone offset.' }),
  submissionType: z.enum(['INDIVIDUAL', 'GROUP'], 'Choose individual or group submission.'),
  targetType: z.enum(['ALL', 'SPECIFIC_GROUPS']),
  groupIds: z
    .array(uuidField)
    .max(200)
    .transform((ids) => [...new Set(ids)]),
};

const requireGroupsForSpecific = (data, ctx) => {
  if (data.targetType === 'SPECIFIC_GROUPS' && !data.groupIds?.length) {
    ctx.addIssue({ code: 'custom', path: ['groupIds'], message: 'Select at least one group.' });
  }
  if (data.groupIds !== undefined && data.targetType === undefined) {
    ctx.addIssue({ code: 'custom', path: ['targetType'], message: 'Send targetType together with groupIds.' });
  }
  if (data.submissionType === 'INDIVIDUAL' && data.targetType === 'SPECIFIC_GROUPS') {
    ctx.addIssue({ code: 'custom', path: ['targetType'], message: 'Individual assignments go to every enrolled student.' });
  }
};

export const createAssignmentSchema = z
  .object({ ...fields, courseId: uuidField, groupIds: fields.groupIds.optional() })
  .superRefine(requireGroupsForSpecific);

export const updateAssignmentSchema = z
  .object({
    title: fields.title.optional(),
    description: fields.description.optional(),
    onedriveUrl: fields.onedriveUrl.optional(),
    dueDate: fields.dueDate.optional(),
    submissionType: fields.submissionType.optional(),
    targetType: fields.targetType.optional(),
    groupIds: fields.groupIds.optional(),
  })
  .superRefine(requireGroupsForSpecific)
  .refine((data) => Object.values(data).some((v) => v !== undefined), 'Send at least one field to update.');

export const confirmSubmissionSchema = z.object({
  notes: z
    .string()
    .trim()
    .max(500, 'Notes can be at most 500 characters.')
    .optional()
    .transform((v) => v || undefined),
});

export const assignmentParams = z.object({ id: uuidField });

export const submissionFilterQuery = z.object({
  status: z.enum(['SUBMITTED', 'ACKNOWLEDGED', 'PENDING', 'OVERDUE'], 'Unknown status filter.').optional(),
});

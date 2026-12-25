import { z } from 'zod';
import { AppError } from '../lib/errors.js';

const CONSTRAINT_MESSAGES = {
  users_email_key: 'An account with this email already exists.',
  users_student_code_key: 'This student ID is already registered.',
  groups_name_ci_key: 'A group with this name already exists in this course.',
  group_members_one_group_per_course: 'This student is already in a group for this course.',
  courses_code_key: 'A course with this code already exists.',
  group_members_pkey: 'This student is already a member of this group.',
};

const PG_ERRORS = {
  23505: [409, 'CONFLICT', 'A record with these details already exists.'],
  23503: [400, 'BAD_REQUEST', 'A referenced record does not exist.'],
  '22P02': [400, 'BAD_REQUEST', 'Invalid identifier format.'],
  22021: [400, 'BAD_REQUEST', 'The text contains characters that can’t be saved.'],
  22008: [400, 'BAD_REQUEST', 'That date is out of range.'],
  23514: [400, 'BAD_REQUEST', 'The data violates a validation rule.'],
};

// Network failures reaching Postgres, plus SQLSTATE classes 08 (connection) and 57P (server shutting down/starting).
const DB_UNAVAILABLE_CODES = new Set(['ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'ETIMEDOUT', 'EAI_AGAIN', '53300']);
const isDbUnavailable = (err) =>
  typeof err.code === 'string' && (DB_UNAVAILABLE_CODES.has(err.code) || /^(08|57P)/.test(err.code));

function send(res, status, code, message, details) {
  res.status(status).json({ error: details ? { code, message, details } : { code, message } });
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof AppError) return send(res, err.status, err.code, err.message, err.details);

  if (err instanceof z.ZodError) {
    const { formErrors, fieldErrors } = z.flattenError(err);
    const details = formErrors.length ? { ...fieldErrors, _form: formErrors } : fieldErrors;
    return send(res, 400, 'VALIDATION_ERROR', formErrors[0] ?? 'Some fields are invalid.', details);
  }

  if (err.type === 'entity.parse.failed') return send(res, 400, 'BAD_REQUEST', 'Malformed JSON body.');
  if (err.type === 'entity.too.large') return send(res, 413, 'PAYLOAD_TOO_LARGE', 'Request body is too large.');
  if (err.type === 'encoding.unsupported' || err.type === 'charset.unsupported') {
    return send(res, 415, 'UNSUPPORTED_MEDIA_TYPE', 'Unsupported request encoding.');
  }

  const pg = PG_ERRORS[err.code];
  if (pg) {
    const [status, code, fallback] = pg;
    return send(res, status, code, CONSTRAINT_MESSAGES[err.constraint] ?? fallback);
  }

  if (isDbUnavailable(err)) {
    console.error('database unavailable:', err.code, err.message);
    return send(res, 503, 'SERVICE_UNAVAILABLE', 'The service is temporarily unavailable. Please try again in a moment.');
  }

  console.error(err);
  return send(res, 500, 'INTERNAL_ERROR', 'Something went wrong. Please try again.');
}

export function notFoundHandler(req, res) {
  send(res, 404, 'NOT_FOUND', `Route ${req.method} ${req.path} not found.`);
}

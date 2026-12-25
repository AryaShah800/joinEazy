import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { AppError, conflict, unauthorized } from '../lib/errors.js';
import { verifyGoogleCredential } from '../lib/googleAuth.js';
import { signToken } from '../middleware/authenticate.js';
import * as sessions from '../repositories/sessionRepository.js';
import * as users from '../repositories/userRepository.js';

// Compared against when the email is unknown, so response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', 10);

const HOME = { STUDENT: '/student', ADMIN: '/professor' };

// Every way of signing in answers the same: the token, the user, and where their role starts.
const session = (user) => ({ token: signToken(user), user, redirectTo: HOME[user.role] });

export async function register({ fullName, email, studentCode, password }) {
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await users.createStudent({ fullName, email, studentCode, passwordHash });
  return session(user);
}

export async function login({ email, password }) {
  const record = await users.findByEmailWithHash(email);
  const ok = await bcrypt.compare(password, record?.passwordHash ?? DUMMY_HASH);
  if (!record || !ok) throw unauthorized('Invalid email or password.');
  const { passwordHash: _omit, ...user } = record;
  return session(user);
}

/**
 * Signs in the student or professor linked to this Google ID. Registration never verifies emails, so an
 * existing account with the same email is linked only after its password is entered once. New accounts
 * are always students and need a student ID.
 */
export async function google({ credential, password, studentCode }) {
  const { googleId, email, fullName } = await verifyGoogleCredential(credential);

  const linked = await users.findByGoogleId(googleId);
  if (linked) return { created: false, ...session(linked) };

  const record = await users.findByEmailWithHash(email);
  if (record) {
    const { passwordHash, ...user } = record;
    if (!password) {
      throw new AppError(409, 'LINK_REQUIRED', 'You already have an account with this email. Enter its password once to connect Google.');
    }
    if (!(await bcrypt.compare(password, passwordHash))) throw unauthorized('Password is incorrect.');
    if (!(await users.linkGoogleId(user.id, googleId))) throw conflict('This email is linked to a different Google account.');
    return { created: false, ...session(user) };
  }

  if (!studentCode) {
    throw new AppError(409, 'STUDENT_ID_REQUIRED', 'Enter your student ID to finish creating your account.');
  }
  // Nobody knows this password, so the account can only be entered through Google.
  const passwordHash = await bcrypt.hash(randomBytes(32).toString('base64url'), 10);
  const user = await users.createGoogleStudent({ fullName, email, studentCode, passwordHash, googleId });
  return { created: true, ...session(user) };
}

export async function logout({ jti, expiresAt }) {
  if (jti) await sessions.revoke(jti, expiresAt);
}

export async function me(userId) {
  const user = await users.findById(userId);
  if (!user) throw unauthorized('Your account no longer exists.');
  return user;
}

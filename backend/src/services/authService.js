import bcrypt from 'bcryptjs';
import { unauthorized } from '../lib/errors.js';
import { signToken } from '../middleware/authenticate.js';
import * as users from '../repositories/userRepository.js';

// Compared against when the email is unknown, so response time doesn't reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', 10);

export async function register({ fullName, email, studentCode, password }) {
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await users.createStudent({ fullName, email, studentCode, passwordHash });
  return { token: signToken(user), user };
}

export async function login({ email, password }) {
  const record = await users.findByEmailWithHash(email);
  const ok = await bcrypt.compare(password, record?.passwordHash ?? DUMMY_HASH);
  if (!record || !ok) throw unauthorized('Invalid email or password.');
  const { passwordHash: _omit, ...user } = record;
  return { token: signToken(user), user };
}

export async function me(userId) {
  const user = await users.findById(userId);
  if (!user) throw unauthorized('Your account no longer exists.');
  return user;
}

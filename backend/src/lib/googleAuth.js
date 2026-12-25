import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env.js';
import { AppError, unauthorized } from './errors.js';

const client = new OAuth2Client();

/**
 * Verifies the ID token from the "Sign in with Google" button. google-auth-library checks the
 * signature, expiry, issuer and that the token was issued for our client ID.
 */
export async function verifyGoogleCredential(credential) {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new AppError(503, 'GOOGLE_NOT_CONFIGURED', 'Google sign-in is not configured on this server.');
  }
  let payload;
  try {
    const ticket = await client.verifyIdToken({ idToken: credential, audience: env.GOOGLE_CLIENT_ID });
    payload = ticket.getPayload();
  } catch {
    throw unauthorized('Google sign-in failed. Try again.');
  }
  if (!payload?.sub || !payload.email || payload.email_verified !== true) {
    throw unauthorized('That Google account has no verified email address.');
  }
  const email = payload.email.trim().toLowerCase();
  return { googleId: payload.sub, email, fullName: (payload.name?.trim() || email.split('@')[0]).slice(0, 80) };
}

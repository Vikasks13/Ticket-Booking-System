import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { AuthenticatedUser } from '../types/index.js';

export function signAccessToken(user: AuthenticatedUser): string {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
    config.jwt.accessSecret,
    { expiresIn: '1h' }
  );
}

export function signRefreshToken(userId: string): string {
  return jwt.sign({ id: userId }, config.jwt.refreshSecret, {
    expiresIn: '7d',
  });
}

export function verifyAccessToken(token: string): AuthenticatedUser | null {
  try {
    return jwt.verify(token, config.jwt.accessSecret) as AuthenticatedUser;
  } catch {
    return null;
  }
}

export function verifyRefreshToken(token: string): { id: string } | null {
  try {
    return jwt.verify(token, config.jwt.refreshSecret) as { id: string };
  } catch {
    return null;
  }
}

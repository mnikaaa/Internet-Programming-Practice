import type { JwtModuleOptions } from '@nestjs/jwt';

// The app refuses to start without a strong secret: a default like "secret"
// would let anyone forge a token for any user.
export function jwtOptions(env: NodeJS.ProcessEnv = process.env): JwtModuleOptions {
  const secret = env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not set. Put a long random value in .env');
  }
  if (secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long');
  }
  return {
    secret,
    signOptions: { expiresIn: '1h' },
  };
}

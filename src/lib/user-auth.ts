import { getTokenFromRequest, verifyToken } from '@/lib/auth';

export function getAuthenticatedUserId(request: Request): string | null {
  const token = getTokenFromRequest(request);
  if (!token) return null;

  const payload = verifyToken(token);
  return typeof payload?.userId === 'string' ? payload.userId : null;
}

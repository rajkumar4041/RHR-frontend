import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useHasAnyRole } from '@/features/auth/useRoles';

/**
 * Blocks direct navigation to a route when the signed-in user lacks all of the
 * allowed roles — redirects home. Mirrors the nav visibility so a role can't
 * reach a page by typing its URL.
 */
export function RoleRoute({ roles, children }: { roles: string[]; children: ReactNode }) {
  const hasAnyRole = useHasAnyRole();
  return hasAnyRole(...roles) ? <>{children}</> : <Navigate to="/" replace />;
}

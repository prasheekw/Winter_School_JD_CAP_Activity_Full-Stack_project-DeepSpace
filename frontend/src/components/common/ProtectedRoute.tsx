import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LoadingState } from './StateMessage';

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl py-8">
        <LoadingState message="Verifying your research session..." />
      </div>
    );
  }

  if (!isAuthenticated) {
    const intendedPath = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?next=${encodeURIComponent(intendedPath)}`} replace />;
  }

  return <>{children}</>;
}

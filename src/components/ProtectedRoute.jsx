import { Navigate, useLocation } from 'react-router-dom';
import { useSession } from '../lib/auth-client.js';

export default function ProtectedRoute({ children }) {
  const { data: session, isPending } = useSession();
  const location = useLocation();

  if (isPending) {
    return <div className="spinner-wrap">Loading…</div>;
  }
  if (!session?.user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return children;
}

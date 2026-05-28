import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../state/AuthContext.js";

export default function ProtectedRoute({ children }) {
  const auth = useAuth();
  const location = useLocation();

  if (!auth.ready) {
    return (
      <div className="boot-screen">
        <span>Загрузка системы безопасности...</span>
      </div>
    );
  }

  if (!auth.isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}

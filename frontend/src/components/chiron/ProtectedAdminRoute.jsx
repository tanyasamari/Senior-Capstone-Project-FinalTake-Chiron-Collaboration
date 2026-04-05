import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const ProtectedAdminRoute = ({ children }) => {
  const { loading, isAdmin } = useAuth();

  if (loading) return null;

  return isAdmin ? children : <Navigate to="/dashboard" replace />;
};

export default ProtectedAdminRoute;

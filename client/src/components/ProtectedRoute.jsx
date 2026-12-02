import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

// Shows its children only if there is a token. Otherwise sends the user to /login.
// If a role is given (like "LIBRARIAN"), the user must also have that role.
// This only hides pages. The real check is the guard on the server.
function ProtectedRoute({ children, role }) {
  const { token, user } = useAuth();
  const location = useLocation();

  if (!token) {
    // remember where they wanted to go, so login can send them back
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (role && user?.role !== role) {
    return (
      <div className="state-box">
        <h2>Not allowed</h2>
        <p>This page is only for {role.toLowerCase()}s.</p>
      </div>
    );
  }

  return children;
}

export default ProtectedRoute;
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Wrap pages that need a logged-in user. Optionally limit them to certain roles,
// e.g. <ProtectedRoute roles={["OFFICER", "ADMIN"]} /> for staff-only pages later.
// loginPath: where to send people who aren't logged in. Staff pages use "/staff/login".
// deniedPath: where to send logged-in people whose role isn't allowed.
export default function ProtectedRoute({ roles, loginPath = "/login", deniedPath = "/" }) {
  const { user, isLoggedIn, checking } = useAuth();
  const location = useLocation();

  // Still asking the backend whether the saved token is valid: wait.
  if (checking) return <p className="status">Checking your account…</p>;

  // Not logged in: go to Log in, remembering where they were heading.
  if (!isLoggedIn) return <Navigate to={loginPath} replace state={{ from: location }} />;

  // Logged in, but not allowed (e.g. a citizen opening an officer page).
  if (roles && !roles.includes(user.role)) return <Navigate to={deniedPath} replace />;

  return <Outlet />;
}
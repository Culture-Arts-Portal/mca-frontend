import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { ROLE_LABELS } from "./labels";

// The top bar of the staff portal. Unlike the public Navbar it has no Home / Services
// links: staff come here to work, and citizens never see it.
// theme / onToggleTheme come from StaffShell (useTheme.js).
export default function StaffHeader({ theme, onToggleTheme }) {
  const { user, isLoggedIn, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/staff/login", { replace: true });
  }

  return (
    <header className="staff-header">
      <div className="container staff-header__inner">
        <Link to={isLoggedIn ? "/staff" : "/staff/login"} className="brand">
          <span className="brand__mark" aria-hidden="true" />
          <span>
            <strong>Culture and Arts</strong>
            <small>Staff portal</small>
          </span>
        </Link>
        <div className="staff-header__tools">
          <button
            type="button"
            className="theme-toggle"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            <span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
            <span className="theme-toggle__text">{theme === "dark" ? "Light mode" : "Dark mode"}</span>
          </button>
        {isLoggedIn && (
          <div className="staff-header__user">
            <span>
              {user.name}
              <small>{ROLE_LABELS[user.role] ?? user.role}</small>
            </span>
            <button type="button" className="btn btn--small btn--ghost" onClick={handleLogout}>Log out</button>
          </div>
        )}
        </div>
      </div>
      <div className="pattern-band" aria-hidden="true" />
    </header>
  );
}

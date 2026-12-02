import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { viewsFor } from "./labels";

// The left column of the staff portal. Case officers see Case management;
// administrators also see Administration.
export default function StaffSidebar() {
  const { user } = useAuth();
  const location = useLocation();
  const isAdmin = user?.role === "ADMIN";
  const currentView = new URLSearchParams(location.search).get("view") ?? "mine";

  // A case list link is "active" only when both the page and the ?view= match.
  const viewLinkClass = (id) =>
    location.pathname === "/staff/cases" && currentView === id ? "side-link active" : "side-link";

  return (
    <nav className="sidebar" aria-label="Staff portal">
      <div className="sidebar__group">
        <p className="sidebar__heading">Case management</p>
        <NavLink to="/staff" end className="side-link">Home</NavLink>
        {viewsFor(user?.role).map((view) => (
          <NavLink key={view.id} to={`/staff/cases?view=${view.id}`} className={() => viewLinkClass(view.id)}>
            {view.label}
          </NavLink>
        ))}
      </div>

      {isAdmin && (
        <div className="sidebar__group">
          <p className="sidebar__heading">Administration</p>
          <NavLink to="/admin" end className="side-link">Statistics</NavLink>
          <NavLink to="/admin/services" end className="side-link">Services and forms</NavLink>
          <NavLink to="/admin/services/new" className="side-link">New service</NavLink>
          <NavLink to="/admin/staff" className="side-link">Staff accounts</NavLink>
        </div>
      )}
    </nav>
  );
}

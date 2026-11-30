import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

// The tabs across the top of every back office page. Admins see the admin tabs too.
export default function StaffNav() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  return (
    <nav className="staff-nav" aria-label="Back office">
      <span className="staff-nav__role">{isAdmin ? "Admin" : "Officer"}</span>
      <NavLink to="/staff" end>Review queue</NavLink>
      {isAdmin && <NavLink to="/admin" end>Dashboard</NavLink>}
      {isAdmin && <NavLink to="/admin/services">Services</NavLink>}
    </nav>
  );
}

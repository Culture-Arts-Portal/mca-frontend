import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

// The tabs across the top of every back office page. Admins see the admin tabs too.
// (Who is logged in, and their role, is shown in the StaffHeader above.)
export default function StaffNav() {
  const { user } = useAuth();
  const isAdmin = user?.role === "ADMIN";

  return (
    <nav className="staff-nav" aria-label="Back office">
      <NavLink to="/staff" end>Review queue</NavLink>
      {isAdmin && <NavLink to="/admin" end>Dashboard</NavLink>}
      {isAdmin && <NavLink to="/admin/services">Services</NavLink>}
    </nav>
  );
}

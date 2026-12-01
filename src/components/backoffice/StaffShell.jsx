import { Outlet } from "react-router-dom";
import StaffHeader from "./StaffHeader";
import useTheme from "./useTheme";
import "../../styles/backoffice.css";

// The frame of every staff page, including the staff login: staff header, page, staff footer.
// It replaces the public Layout (Navbar + Footer) for everything under /staff and /admin.
export default function StaffShell() {
  const { theme, toggleTheme } = useTheme(); // light / dark mode, see useTheme.js
  return (
    <div className="layout staff-portal">
      <StaffHeader theme={theme} onToggleTheme={toggleTheme} />
      <main className="staff-main">
        <Outlet />
      </main>
      <footer className="footer">
        <div className="staff-footer footer__inner">
          <p>Ministry of Culture and Arts: staff portal</p>
          <p>For authorised ministry staff only. Student learning project.</p>
        </div>
      </footer>
    </div>
  );
}

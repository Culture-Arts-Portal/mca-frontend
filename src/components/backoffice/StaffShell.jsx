import { Outlet } from "react-router-dom";
import StaffHeader from "./StaffHeader";
import "../../styles/backoffice.css";

// The frame of every staff page, including the staff login: staff header, page, staff footer.
// It replaces the public Layout (Navbar + Footer) for everything under /staff and /admin.
export default function StaffShell() {
  return (
    <div className="layout staff-portal">
      <StaffHeader />
      <main className="container main">
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container footer__inner">
          <p>Ministry of Culture and Arts: staff portal</p>
          <p>For authorised ministry staff only. Student learning project.</p>
        </div>
      </footer>
    </div>
  );
}

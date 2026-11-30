import { Outlet } from "react-router-dom";
import StaffNav from "./StaffNav";
import "../../styles/backoffice.css";

// Wraps every back office page: the staff tabs, then the page itself.
// It sits inside the main Layout, so the site Navbar and Footer stay the same.
export default function StaffLayout() {
  return (
    <div className="staff">
      <StaffNav />
      <Outlet />
    </div>
  );
}

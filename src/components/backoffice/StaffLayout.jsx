import { Outlet } from "react-router-dom";
import StaffNav from "./StaffNav";

// The tabs (Review queue, Dashboard, Services) above every logged-in staff page.
// It sits inside StaffShell, which provides the staff header and footer.
export default function StaffLayout() {
  return (
    <div className="staff">
      <StaffNav />
      <Outlet />
    </div>
  );
}

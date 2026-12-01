import { Outlet } from "react-router-dom";
import StaffSidebar from "./StaffSidebar";

// Two columns for every logged-in staff page: the sidebar on the left, the work on the right.
// It sits inside StaffShell, which provides the staff header and footer.
export default function StaffLayout() {
  return (
    <div className="workspace">
      <StaffSidebar />
      <div className="workspace__main">
        <Outlet />
      </div>
    </div>
  );
}

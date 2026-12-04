import { Routes, Route } from "react-router-dom";
import Layout from "../components/layout/Layout";
import ProtectedRoute from "./ProtectedRoute";
import Home from "../pages/public/Home";
import Services from "../pages/public/Services";
import Login from "../pages/public/Login";
import Register from "../pages/public/Register";
import NotFound from "../pages/public/NotFound";
import MyApplications from "../pages/citizen/MyApplications";
import ServiceDetails from "../pages/public/ServiceDetails";
import Apply from "../pages/citizen/Apply";
// Back office (Person 5)
import StaffShell from "../components/backoffice/StaffShell";
import StaffLayout from "../components/backoffice/StaffLayout";
import StaffLogin from "../pages/admin/StaffLogin";
import StaffHome from "../pages/admin/StaffHome";
import StaffAccounts from "../pages/admin/StaffAccounts";
import ReviewQueue from "../pages/admin/ReviewQueue";
import ApplicationReview from "../pages/admin/ApplicationReview";
import Dashboard from "../pages/admin/Dashboard";
import ServiceList from "../pages/admin/ServiceList";
import ServiceBuilder from "../pages/admin/ServiceBuilder";
import Resubmit from "../pages/citizen/Resubmit";
import ApplicationDetails from "../pages/citizen/ApplicationDetails";
export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Anyone can see these */}
        <Route path="/" element={<Home />} />
        <Route path="/services" element={<Services />} />
        <Route path="/services/:slug" element={<ServiceDetails />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Logged-in users only */}
        <Route element={<ProtectedRoute />}>
          <Route path="/my-applications" element={<MyApplications />} />
          <Route path="/my-applications/:referenceNo" element={<ApplicationDetails />} />
          <Route path="/my-applications/:referenceNo/resubmit" element={<Resubmit />} />
          <Route path="/apply/:slug" element={<Apply />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Staff portal (Person 5): its own header, footer and login, separate from the public site */}
      <Route element={<StaffShell />}>
        <Route path="/staff/login" element={<StaffLogin />} />

        <Route element={<ProtectedRoute roles={["OFFICER", "ADMIN"]} loginPath="/staff/login" />}>
          <Route element={<StaffLayout />}>
            <Route path="/staff" element={<StaffHome />} />
            <Route path="/staff/cases" element={<ReviewQueue />} />
            <Route path="/staff/applications/:referenceNo" element={<ApplicationReview />} />

            {/* Admins only */}
            <Route element={<ProtectedRoute roles={["ADMIN"]} loginPath="/staff/login" deniedPath="/staff" />}>
              <Route path="/admin" element={<Dashboard />} />
              <Route path="/admin/services" element={<ServiceList />} />
              <Route path="/admin/services/new" element={<ServiceBuilder />} />
              <Route path="/admin/services/:id/edit" element={<ServiceBuilder />} />
              <Route path="/admin/staff" element={<StaffAccounts />} />
            </Route>
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}
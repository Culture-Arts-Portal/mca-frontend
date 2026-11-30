import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import Field from "../../components/FormField";

// /staff/login: the door for officers and admins. It calls POST /api/auth/staff/login,
// which refuses citizen accounts, so a citizen can't get into the staff portal from here.
function validate(v) {
  const errors = {};
  if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) errors.email = "Enter your ministry email.";
  if (!v.password) errors.password = "Enter your password.";
  return errors;
}

const STAFF = ["OFFICER", "ADMIN"];

export default function StaffLogin() {
  const { user, staffLogin, checking } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Sent here from a staff page? Go back there afterwards. Otherwise start at the queue.
  const goTo = location.state?.from?.pathname || "/staff";

  if (checking) return <p className="status">Checking your account…</p>;
  if (user && STAFF.includes(user.role)) return <Navigate to={goTo} replace />;

  function handleChange(e) {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setServerError("");
    try {
      await staffLogin(values.email.trim().toLowerCase(), values.password);
      navigate(goTo, { replace: true });
    } catch (err) {
      setServerError(err.message); // e.g. "This sign-in is for ministry staff only..."
    } finally {
      setSubmitting(false);
    }
  }

  const fieldProps = (name) => ({ name, value: values[name], error: errors[name], onChange: handleChange });

  return (
    <section className="auth-card staff-login">
      <p className="staff-nav__role staff-login__tag">Staff</p>
      <h1>Staff sign in</h1>
      <p className="lead">For ministry officers and administrators.</p>

      {serverError && (
        <div className="notice notice--error" role="alert">
          <strong>We couldn’t sign you in.</strong> {serverError}
          {serverError.includes("Citizens log in") && <> <Link to="/login">Go to the citizen login</Link>.</>}
        </div>
      )}

      <form className="form" onSubmit={handleSubmit} noValidate>
        <Field label="Ministry email" type="email" autoComplete="username" {...fieldProps("email")} />
        <Field label="Password" type="password" autoComplete="current-password" {...fieldProps("password")} />
        <button className="btn btn--block" type="submit" disabled={submitting}>
          {submitting ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="auth-switch">
        Not ministry staff? <Link to="/login">Citizen login</Link>
      </p>
    </section>
  );
}

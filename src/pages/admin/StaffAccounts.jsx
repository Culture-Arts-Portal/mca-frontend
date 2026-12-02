import { useEffect, useState } from "react";
import { changeStaffRole, createStaff, getStaff, updateStaff } from "../../api/backOffice";
import { useAuth } from "../../context/AuthContext";
import { ROLE_LABELS, formatDate } from "../../components/backoffice/labels";

// /admin/staff: administrators only. The ONLY place a case officer or administrator
// account is created. Citizens still create their own accounts on the public site.

const ROLE_CHOICES = [
  { value: "OFFICER", label: "Case officer", hint: "Reviews applications and approves, returns or rejects them at officer steps." },
  { value: "ADMIN", label: "Administrator", hint: "Everything a case officer does, plus admin steps, services, statistics and staff accounts." },
];

// A temporary password that's easy to read out: no 0/O or 1/l/I, always with a number.
function makePassword() {
  const letters = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
  const digits = "23456789";
  const pick = (set, n) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => set[x % set.length]).join("");
  return `${pick(letters, 4)}-${pick(letters, 4)}-${pick(digits, 3)}`;
}

const EMPTY = { name: "", email: "", phone: "", role: "OFFICER", password: "" };

function validate(v) {
  const errors = {};
  if (v.name.trim().length < 2) errors.name = "Enter their full name.";
  if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) errors.email = "Enter a valid email address.";
  if (v.phone.trim() && !/^(?:0|\+260)\d{9}$/.test(v.phone.replace(/\s/g, ""))) errors.phone = "Use 0971234567 or +260971234567.";
  if (v.password.length < 8) errors.password = "Use at least 8 characters, or press Generate.";
  return errors;
}

function AddStaffForm({ onCreated }) {
  const [values, setValues] = useState(() => ({ ...EMPTY, password: makePassword() }));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  const set = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
    setServerError("");
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      const created = await createStaff({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        phone: values.phone.replace(/\s/g, "") || undefined,
        role: values.role,
        password: values.password,
      });
      onCreated(created, values.password);
      setValues({ ...EMPTY, password: makePassword() });
    } catch (err) {
      setServerError(err.message); // e.g. "An account with this email already exists"
    } finally {
      setSaving(false);
    }
  }

  const field = (name, label, props = {}) => (
    <div className="field">
      <label htmlFor={`staff-${name}`}>{label}</label>
      <input
        id={`staff-${name}`}
        className="input"
        value={values[name]}
        onChange={(e) => set(name, e.target.value)}
        aria-invalid={Boolean(errors[name])}
        {...props}
      />
      {errors[name] && <p className="field-error">{errors[name]}</p>}
    </div>
  );

  return (
    <form className="panel staff-form" onSubmit={handleSubmit} noValidate>
      <h2>Add a staff member</h2>
      {field("name", "Full name", { autoComplete: "off" })}
      {field("email", "Ministry email", { type: "email", autoComplete: "off" })}
      {field("phone", <>Phone <span className="optional">(optional)</span></>, { type: "tel", placeholder: "0971234567" })}

      <fieldset>
        <legend className="field-label">Role</legend>
        <div className="role-choices">
          {ROLE_CHOICES.map((r) => (
            <label key={r.value} className={`role-choice ${values.role === r.value ? "is-on" : ""}`}>
              <input type="radio" name="role" value={r.value} checked={values.role === r.value} onChange={() => set("role", r.value)} />
              <span>
                <strong>{r.label}</strong>
                <small>{r.hint}</small>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="field">
        <label htmlFor="staff-password">Temporary password</label>
        <div className="input-row">
          <input
            id="staff-password"
            className="input input--code"
            value={values.password}
            onChange={(e) => set("password", e.target.value)}
            aria-invalid={Boolean(errors.password)}
            autoComplete="new-password"
          />
          <button type="button" className="btn btn--small btn--ghost" onClick={() => set("password", makePassword())}>Generate</button>
        </div>
        {errors.password
          ? <p className="field-error">{errors.password}</p>
          : <p className="field-hint">Give it to them privately. It’s shown once, after you create the account.</p>}
      </div>

      {serverError && <p className="field-error" role="alert">{serverError}</p>}
      <button type="submit" className="btn btn--block" disabled={saving}>{saving ? "Creating…" : "Create account"}</button>
    </form>
  );
}

// One row's role, with a Save button that only appears after a change.
function RoleCell({ member, isMe, onChanged }) {
  const [role, setRole] = useState(member.role);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (isMe) return <span>{ROLE_LABELS[member.role]} <span className="you-tag you-tag--muted">You</span></span>;

  async function save() {
    setSaving(true);
    setError("");
    try {
      onChanged(await changeStaffRole(member.id, role));
    } catch (err) {
      setError(err.message);
      setRole(member.role);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="role-cell">
      <select className="input input--short" aria-label={`Role for ${member.name}`} value={role} onChange={(e) => setRole(e.target.value)}>
        {ROLE_CHOICES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
      </select>
      {role !== member.role && (
        <button type="button" className="btn btn--small" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</button>
      )}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

// Suspend or restore one person's access. Suspending asks for a second click first, on the page
// (no pop-up), and says what happens to their open cases.
function AccessCell({ member, isMe, onChanged, onMessage }) {
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const suspended = Boolean(member.suspendedAt);

  if (isMe) return <span className="access access--active">Active</span>;

  async function save(nextSuspended) {
    setSaving(true);
    setError("");
    try {
      const updated = await updateStaff(member.id, { suspended: nextSuspended });
      onChanged(updated);
      setConfirming(false);
      onMessage(nextSuspended
        ? `${member.name} is suspended and can’t sign in.${updated.unassignedCases ? ` ${updated.unassignedCases} open case${updated.unassignedCases === 1 ? " is" : "s are"} back in Unassigned.` : ""}`
        : `${member.name} can sign in again.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="access-cell">
      <span className={`access ${suspended ? "access--suspended" : "access--active"}`}>{suspended ? "Suspended" : "Active"}</span>
      {suspended ? (
        <button type="button" className="link-btn" onClick={() => save(false)} disabled={saving}>{saving ? "Restoring…" : "Restore access"}</button>
      ) : confirming ? (
        <span className="confirm-inline">
          <span>Suspend {member.name.split(" ")[0]}?{member.role === "OFFICER" ? " Their open cases go back to Unassigned." : ""}</span>
          <button type="button" className="btn btn--small btn--danger" onClick={() => save(true)} disabled={saving}>{saving ? "Suspending…" : "Suspend"}</button>
          <button type="button" className="link-btn" onClick={() => setConfirming(false)} disabled={saving}>Cancel</button>
        </span>
      ) : (
        <button type="button" className="link-btn link-btn--danger" onClick={() => setConfirming(true)}>Suspend</button>
      )}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

export default function StaffAccounts() {
  const { user } = useAuth();
  const [staff, setStaff] = useState(null);
  const [error, setError] = useState("");
  const [created, setCreated] = useState(null); // { member, password } shown once
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    getStaff().then(setStaff).catch((err) => setError(err.message));
  }, []);

  function handleCreated(member, password) {
    setStaff((prev) => [...(prev ?? []), member]);
    setCreated({ member, password });
    setCopied(false);
  }

  const signInText = created &&
    `Ministry of Culture and Arts staff portal\nSign in: ${window.location.origin}/staff/login\nEmail: ${created.member.email}\nTemporary password: ${created.password}`;

  async function copyDetails() {
    try {
      await navigator.clipboard.writeText(signInText);
      setCopied(true);
    } catch {
      setCopied(false); // clipboard not allowed: the details are still on screen to copy by hand
    }
  }

  const admins = staff?.filter((m) => m.role === "ADMIN").length ?? 0;

  return (
    <section className="staff-page">
      <header className="staff-page__head">
        <div>
          <h1>Staff accounts</h1>
          <p className="muted">
            Only administrators can create case officer and administrator accounts. Citizens create their own on the public site.
          </p>
        </div>
      </header>

      {message && (
        <div className="notice notice--success" role="status">
          {message} <button type="button" className="link-btn" onClick={() => setMessage("")}>Dismiss</button>
        </div>
      )}

      {created && (
        <div className="notice notice--success credentials" role="status">
          <strong>{ROLE_LABELS[created.member.role]} account created for {created.member.name}.</strong>
          <p>Give them these sign-in details privately. The password won’t be shown again.</p>
          <pre>{signInText}</pre>
          <div className="row-actions">
            <button type="button" className="btn btn--small" onClick={copyDetails}>{copied ? "Copied" : "Copy details"}</button>
            <button type="button" className="btn btn--small btn--ghost" onClick={() => setCreated(null)}>Done</button>
          </div>
        </div>
      )}

      <div className="staff-grid">
        <div className="panel">
          <div className="panel__head">
            <h2>Ministry staff</h2>
            {staff && (
              <span className="field-hint">
                {staff.length} people · {staff.filter((m) => m.suspendedAt).length} suspended · {admins} administrator{admins === 1 ? "" : "s"}, {staff.length - admins} case officer{staff.length - admins === 1 ? "" : "s"}
              </span>
            )}
          </div>

          {error && <div className="notice notice--error" role="alert"><strong>Staff couldn’t load.</strong> {error}</div>}
          {!staff && !error && <p className="status">Loading staff…</p>}

          {staff && (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Email</th>
                    <th scope="col">Phone</th>
                    <th scope="col">Role</th>
                    <th scope="col">Access</th>
                    <th scope="col">Added</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((m) => (
                    <tr key={m.id} className={m.suspendedAt ? "row--suspended" : undefined}>
                      <td className="nowrap"><strong>{m.name}</strong></td>
                      <td className="wrap-anywhere">{m.email}</td>
                      <td className="nowrap">{m.phone ?? "—"}</td>
                      <td>
                        <RoleCell
                          member={m}
                          isMe={m.id === user.id}
                          onChanged={(updated) => setStaff((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))}
                        />
                      </td>
                      <td>
                        <AccessCell
                          member={m}
                          isMe={m.id === user.id}
                          onChanged={(updated) => setStaff((prev) => prev.map((x) => (x.id === updated.id ? updated : x)))}
                          onMessage={setMessage}
                        />
                      </td>
                      <td className="nowrap">{formatDate(m.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="field-hint">Role changes and suspensions apply straight away. A suspended person can’t sign in until an administrator restores their access.</p>
        </div>

        <AddStaffForm onCreated={handleCreated} />
      </div>
    </section>
  );
}

import { useState } from "react";
import { useAuth } from "../context/AuthContext";

const roles = ["admin", "teacher", "staff"];

export default function AuthPanel() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState("login");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "teacher",
    department: "Academics",
  });

  const updateField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "register") {
        await register(form);
      }
      await login(form.email, form.password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="auth-shell">
      <div className="auth-bg-shape" />
      <form className="auth-card" onSubmit={handleSubmit}>
        <p className="eyebrow">EduSync AI</p>
        <h1>School Communication Copilot</h1>
        <p className="subtle">Automate updates, approvals, and daily coordination across departments.</p>

        {mode === "register" && (
          <input
            placeholder="Full name"
            value={form.full_name}
            onChange={(e) => updateField("full_name", e.target.value)}
            required
          />
        )}

        <input
          type="email"
          placeholder="School email"
          value={form.email}
          onChange={(e) => updateField("email", e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={(e) => updateField("password", e.target.value)}
          required
        />

        {mode === "register" && (
          <>
            <select value={form.role} onChange={(e) => updateField("role", e.target.value)}>
              {roles.map((role) => (
                <option value={role} key={role}>
                  {role}
                </option>
              ))}
            </select>
            <input
              placeholder="Department"
              value={form.department}
              onChange={(e) => updateField("department", e.target.value)}
              required
            />
          </>
        )}

        {error && <p className="error-text">{error}</p>}

        <button disabled={busy} type="submit">
          {busy ? "Processing..." : mode === "login" ? "Sign In" : "Create Account"}
        </button>
        <button
          type="button"
          className="secondary"
          onClick={() => setMode((prev) => (prev === "login" ? "register" : "login"))}
        >
          {mode === "login" ? "Need an account? Register" : "Already have an account? Sign In"}
        </button>
      </form>
    </section>
  );
}

import { useState } from "react";
import { useAuth } from "../contexts/AuthContext";

export default function Login() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "var(--chalk-100)" }}>
      <div style={{ width: 400, padding: 32, background: "#fff", borderRadius: 12, boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 24, marginBottom: 4, textAlign: "center" }}>Teacher Assistant</h1>
        <p style={{ fontSize: 13, color: "#5b6b64", textAlign: "center", marginBottom: 24 }}>{mode === "login" ? "Sign in to your account" : "Create a new account"}</p>

        {error && <div style={{ padding: "8px 12px", background: "#fdecea", borderRadius: 6, color: "#7a2c22", fontSize: 13, marginBottom: 16 }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          {mode === "register" && (
            <div style={{ marginBottom: 12 }}>
              <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>Full Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} required style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--chalk-200)", fontSize: 13 }} />
            </div>
          )}
          <div style={{ marginBottom: 12 }}>
            <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--chalk-200)", fontSize: 13 }} />
          </div>
          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} style={{ width: "100%", padding: "8px 12px", borderRadius: 6, border: "1px solid var(--chalk-200)", fontSize: 13 }} />
          </div>
          <button type="submit" disabled={loading} style={{ width: "100%", padding: "10px 0", borderRadius: 8, border: "none", background: loading ? "#9ca3af" : "var(--ink-900)", color: "var(--chalk-100)", fontWeight: 600, fontSize: 14, cursor: loading ? "not-allowed" : "pointer" }}>
            {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>

        <p style={{ fontSize: 12, color: "#5b6b64", textAlign: "center", marginTop: 16 }}>
          {mode === "login" ? "Don't have an account? " : "Already have an account? "}
          <button onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }} style={{ background: "none", border: "none", color: "var(--amber-600)", fontWeight: 600, cursor: "pointer", fontSize: 12 }}>
            {mode === "login" ? "Register" : "Sign In"}
          </button>
        </p>
      </div>
    </div>
  );
}

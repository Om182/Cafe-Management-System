import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function AdminLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        ""https://cafe-management-system-1-5s4v.onrender.com/api/admin/login"",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ username, password }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Login failed.");
      }

      if (!result.token) {
        throw new Error("The server did not return an authentication token.");
      }

      localStorage.setItem("adminToken", result.token);
      localStorage.setItem("adminUsername", result.username);

      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Could not connect to the backend.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app admin-login-page">
      <header className="navbar">
        <Link className="brand" to="/menu">
          <span className="brand-icon">☕</span>
          <span>
            <strong>Bean &amp; Bloom</strong>
            <small>CAFE MANAGEMENT</small>
          </span>
        </Link>

        <nav className="nav-links">
          <Link className="nav-page-link" to="/menu">
            Public Menu
          </Link>
        </nav>
      </header>

      <main className="login-container">
        <section className="login-card">
          <div className="login-icon">☕</div>

          <span className="eyebrow">WELCOME BACK</span>
          <h1>Admin Login<span>.</span></h1>
          <p>Sign in to manage your cafe menu and dashboard.</p>

          {error && (
            <p className="error-message" role="alert">
              {error}
            </p>
          )}

          <form className="login-form" onSubmit={handleSubmit}>
            <label>
              Username
              <input
                type="text"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Enter your admin username"
                autoComplete="username"
                required
              />
            </label>

            <label>
              Password
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
            </label>

            <button
              type="submit"
              className="submit-button"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign In"}
              {!loading && <span>→</span>}
            </button>
          </form>

          <Link className="login-back-link" to="/menu">
            ← Back to public menu
          </Link>
        </section>
      </main>

      <footer className="footer">
        <span>Bean &amp; Bloom · Made with ♥ for coffee lovers</span>
      </footer>
    </div>
  );
}

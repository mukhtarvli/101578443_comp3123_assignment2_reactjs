import { useState } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../api/errorMessage";

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Controlled form fields
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const sessionExpired =
    new URLSearchParams(location.search).get("session") === "expired";

  // Already logged-in users go to the employee list
  if (isAuthenticated) {
    return <Navigate to="/employees" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting) return;

    setError("");

    const trimmedIdentifier = identifier.trim();

    if (!trimmedIdentifier || !password) {
      setError("Enter your username or email and password.");
      return;
    }

    const isEmail = trimmedIdentifier.includes("@");

    if (
      isEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedIdentifier)
    ) {
      setError("Enter a valid email address.");
      return;
    }

    // Send exactly one identifier, as required by the backend
    const credentials = isEmail
      ? { email: trimmedIdentifier, password }
      : { username: trimmedIdentifier, password };

    setIsSubmitting(true);

    try {
      await login(credentials);

      // Return to a protected employee page if one was requested
      const requestedPath = location.state?.from;
      const destination =
        typeof requestedPath === "string" &&
        (requestedPath === "/employees" ||
          requestedPath.startsWith("/employees/"))
          ? requestedPath
          : "/employees";

      navigate(destination, { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="login-title">
        <h1 id="login-title">Welcome back</h1>
        <p>Log in to manage your employees.</p>

        {sessionExpired && (
          <p className="message" role="status">
            Your session is no longer valid. Please log in again.
          </p>
        )}

        {location.state?.registered && (
          <p className="success-message" role="status">
            Account created successfully. You can now log in.
          </p>
        )}

        {error && (
          <p id="login-error" className="error-message" role="alert">
            {error}
          </p>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isSubmitting}
          aria-describedby={error ? "login-error" : undefined}
        >
          <div className="form-group">
            <label htmlFor="identifier">Username or email</label>
            <input
              id="identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={isSubmitting}
              required
            />
          </div>

          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Logging in…" : "Log in"}
          </button>
        </form>

        <p>
          Don&apos;t have an account? <Link to="/signup">Sign up</Link>
        </p>
      </section>
    </main>
  );
}
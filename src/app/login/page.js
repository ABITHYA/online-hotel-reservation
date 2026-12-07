"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useUser } from "@/context/UserContext";

// Messages for the ?error= and ?password_reset= values that the auth
// callback, confirm and reset-password pages send here.
const LINK_ERROR = "That sign-in link is invalid or has expired. Sign in below, or request a new link.";
const ERROR_MESSAGES = {
  auth_callback_failed: LINK_ERROR,
  confirm_failed: LINK_ERROR,
  otp_expired: "That link has expired. Sign in below, or request a new link.",
  access_denied: LINK_ERROR,
};

// Only same-site paths are allowed as the post-login destination.
function safeNext(value) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) {
    return "/dashboard";
  }
  return value;
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const { reloadProfile } = useUser();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const linkError = searchParams.get("error");
  const notice = searchParams.get("password_reset") === "success"
    ? "Your password was updated. Sign in with your new password."
    : "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email, password }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error?.message || result.message || "Login failed");
      }

      // Update the header and checkout prefill with the signed-in account
      await reloadProfile();
      router.push(next);
      router.refresh();
    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 400, margin: "70px auto", padding: 24 }}>
      <h1>Customer Login</h1>
      <p>Sign in to access your hotel booking dashboard.</p>

      {notice && <p role="status" style={{ color: "#166534" }}>{notice}</p>}
      {linkError && !error && (
        <p role="alert" style={{ color: "red" }}>{ERROR_MESSAGES[linkError] || LINK_ERROR}</p>
      )}

      <form onSubmit={handleLogin}>
        <label>Email address</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          style={{
            display: "block",
            width: "100%",
            padding: 12,
            margin: "8px 0 18px",
            backgroundColor: "#ffffff",
            color: "#000000",
            border: "1px solid #cccccc",
            borderRadius: 6,
          }}
        />

        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          style={{
            display: "block",
            width: "100%",
            padding: 12,
            margin: "8px 0 8px",
            backgroundColor: "#ffffff",
            color: "#000000",
            border: "1px solid #cccccc",
            borderRadius: 6,
          }}
        />

        <div style={{ textAlign: "right", marginBottom: 18 }}>
          <a
            href="/forgot-password"
            style={{ color: "#2563eb", textDecoration: "none" }}
          >
            Forgot Password?
          </a>
        </div>

        {error && <p style={{ color: "red" }}>{error}</p>}

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: "12px 24px",
            backgroundColor: "#2563eb",
            color: "#ffffff",
            border: "none",
            borderRadius: 6,
            cursor: "pointer",
          }}
        >
          {loading ? "Signing in..." : "Login"}
        </button>
      </form>

      <p style={{ marginTop: 18 }}>
        New to Staylane?{" "}
        <a href="/auth/signup" style={{ color: "#2563eb", textDecoration: "none" }}>
          Create an account
        </a>
      </p>
    </main>
  );
}

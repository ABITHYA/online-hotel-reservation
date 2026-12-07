"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@/context/UserContext";

export default function SignupPage() {
  const router = useRouter();
  const { reloadProfile } = useUser();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!fullName.trim()) return setError("Please enter your full name.");
    if (!email.trim()) return setError("Please enter your email address.");
    if (password.length < 8 || new TextEncoder().encode(password).length > 72) {
      return setError("Password must be 8 to 72 characters.");
    }
    if (password !== confirmPassword) return setError("Passwords do not match.");

    setLoading(true);
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ fullName: fullName.trim(), email: email.trim(), password }),
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error?.message || result.message || "Registration failed");
      }

      if (result.data.signedIn) {
        setMessage("Your account was created. Redirecting to your dashboard...");
        await reloadProfile();
        router.push("/dashboard");
        router.refresh();
      } else {
        setMessage(`Your account was created. Check ${email.trim()} and click the verification link in the email before logging in.`);
      }
    } catch (signupError) {
      setError(signupError.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 400, margin: "70px auto", padding: 24 }}>
      <h1>Create an account</h1>
      <p>Register to book hotels and manage your reservations.</p>
      <form onSubmit={handleSignup}>
        <label htmlFor="full-name">Full name</label>
        <input id="full-name" type="text" value={fullName} onChange={(event) => setFullName(event.target.value)} required maxLength={100} autoComplete="name" style={inputStyle} />
        <label htmlFor="email">Email address</label>
        <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="email" style={inputStyle} />
        <label htmlFor="password">Password</label>
        <input id="password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} maxLength={72} autoComplete="new-password" style={inputStyle} />
        <label htmlFor="confirm-password">Confirm password</label>
        <input id="confirm-password" type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} required autoComplete="new-password" style={inputStyle} />
        {error && <p role="alert" style={{ color: "red" }}>{error}</p>}
        {message && <p role="status" style={{ color: "#166534" }}>{message}</p>}
        <button type="submit" disabled={loading} style={buttonStyle}>
          {loading ? "Creating account..." : "Register"}
        </button>
      </form>
      <p style={{ marginTop: 18 }}>
        Already have an account?{" "}
        <a href="/login" style={{ color: "#2563eb", textDecoration: "none" }}>Login</a>
      </p>
    </main>
  );
}

const inputStyle = {
  display: "block", width: "100%", padding: 12, margin: "8px 0 18px",
  backgroundColor: "#ffffff", color: "#000000", border: "1px solid #cccccc", borderRadius: 6,
};
const buttonStyle = {
  padding: "12px 24px", backgroundColor: "#2563eb", color: "#ffffff",
  border: "none", borderRadius: 6, cursor: "pointer",
};


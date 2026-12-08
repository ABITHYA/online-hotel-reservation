import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

// The reset link emailed from here opens /reset-password.
export default async function ForgotPasswordPage({ searchParams }) {
  const { email } = await searchParams;
  return <ForgotPasswordForm resetPath="/reset-password" initialEmail={typeof email === "string" ? email : ""} />;
}

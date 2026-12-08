import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

// The reset link emailed from here opens /auth/reset-password. The admin
// sign-in page links here with ?email= to prefill the address.
export default async function AuthForgotPasswordPage({ searchParams }) {
  const { email } = await searchParams;
  return <ForgotPasswordForm resetPath="/auth/reset-password" initialEmail={typeof email === "string" ? email : ""} />;
}

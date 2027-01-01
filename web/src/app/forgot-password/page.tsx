import type { Metadata } from "next";
import ForgotPasswordForm from "./ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Reset your ELYVANTRE account password securely with an email OTP.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}

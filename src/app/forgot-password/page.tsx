import type { Metadata } from "next";
import { AuthFormClient } from "@/components/auth/auth-form-client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Request a password reset email for your Lunex Community account.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthFormClient
      mode="forgot-password"
      isConfigured={isSupabaseConfigured()}
    />
  );
}

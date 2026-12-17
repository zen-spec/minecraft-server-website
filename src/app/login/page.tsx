import type { Metadata } from "next";
import { AuthFormClient } from "@/components/auth/auth-form-client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Log In",
  description: "Log in to your Lunex Community account.",
};

export default function LoginPage() {
  return <AuthFormClient mode="login" isConfigured={isSupabaseConfigured()} />;
}

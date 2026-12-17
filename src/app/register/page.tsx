import type { Metadata } from "next";
import { AuthFormClient } from "@/components/auth/auth-form-client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata: Metadata = {
  title: "Register",
  description: "Create your Lunex Community member account.",
};

export default function RegisterPage() {
  return (
    <AuthFormClient mode="register" isConfigured={isSupabaseConfigured()} />
  );
}

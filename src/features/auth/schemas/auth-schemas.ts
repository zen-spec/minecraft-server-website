import { z } from "zod";
import {
  displayNameSchema,
  emailSchema,
  minecraftIgnSchema,
  passwordSchema,
  usernameSchema,
} from "@/lib/security/validation";

export const loginFormSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, "Enter your password."),
  })
  .strict();

export const registerFormSchema = z
  .object({
    displayName: displayNameSchema,
    username: usernameSchema,
    minecraftIgn: minecraftIgnSchema.optional(),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: "You must accept the Terms of Service and Privacy Policy.",
    }),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z
  .object({
    email: emailSchema,
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type LoginFormInput = z.infer<typeof loginFormSchema>;
export type RegisterFormInput = z.infer<typeof registerFormSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

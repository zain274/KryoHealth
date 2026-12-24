import { z } from "zod";
const email = z.string().trim().toLowerCase().email("Enter a valid email address").max(190);
export const passwordRule = z.string().min(10, "At least 10 characters").max(128)
  .regex(/[a-z]/, "Include a lowercase letter").regex(/[A-Z]/, "Include an uppercase letter").regex(/\d/, "Include a number");
export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password").max(128) });
export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(100),
  email,
  phone: z.string().trim().regex(/^\+?[0-9\s-]{7,20}$/, "Enter a valid phone number").optional().or(z.literal("")),
  password: passwordRule,
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({
  token: z.string().min(32).max(128), password: passwordRule, confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, { path: ["confirmPassword"], message: "Passwords do not match" });

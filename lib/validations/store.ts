import { z } from "zod";
const phone = z.string().trim().regex(/^\+?[0-9\s-]{7,20}$/, "Enter a valid phone number");
export const checkoutSchema = z.object({
  firstName: z.string().trim().min(1, "Required").max(60), lastName: z.string().trim().min(1, "Required").max(60),
  email: z.string().trim().toLowerCase().email("Enter a valid email"), phone,
  addressLine: z.string().trim().min(5, "Enter your full address").max(250), city: z.string().trim().min(2, "Required").max(80),
  province: z.string().trim().min(2, "Required").max(80), postalCode: z.string().trim().max(12).optional(),
  notes: z.string().trim().max(500).optional(), paymentMethod: z.enum(["COD", "BANK_TRANSFER", "ONLINE"]),
});
export const addressSchema = z.object({
  label: z.string().trim().max(40).optional(), firstName: z.string().trim().min(1).max(60), lastName: z.string().trim().min(1).max(60),
  phone, line1: z.string().trim().min(5).max(250), city: z.string().trim().min(2).max(80), province: z.string().trim().min(2).max(80), postalCode: z.string().trim().max(12).optional(),
});
export const profileSchema = z.object({ name: z.string().trim().min(2).max(100), phone: phone.optional().or(z.literal("")) });
export const reviewSchema = z.object({ productId: z.string().min(1), rating: z.coerce.number().int().min(1).max(5), title: z.string().trim().max(120).optional(), body: z.string().trim().min(5, "Write a few words").max(2000) });
export const trackSchema = z.object({ orderNumber: z.string().trim().toUpperCase().min(6).max(40), contact: z.string().trim().min(3).max(190) });
export const newsletterSchema = z.object({ email: z.string().trim().toLowerCase().email("Enter a valid email").max(190) });

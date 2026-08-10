import { z } from "zod";
import { ORGANIZATION_CATEGORIES } from "../constants/organization.constants";

export const createOrganizationSchema = z
  .object({
    organizationName: z
      .string()
      .trim()
      .min(3, "Organization name must be at least 3 characters.")
      .max(100, "Organization name cannot exceed 100 characters."),

    organizationShortName: z
      .string()
      .trim()
      .min(2, "Short name must be at least 2 characters.")
      .max(20, "Short name cannot exceed 20 characters."),

    organizationEmail: z
      .string()
      .trim()
      .email("Invalid organization email."),

    category: z.enum(ORGANIZATION_CATEGORIES),

    description: z
      .string()
      .trim()
      .min(10, "Description must be at least 10 characters.")
      .max(500),

    country: z.string().trim().min(2, "Country is required."),

    state: z.string().trim().min(2, "State is required."),

    lga: z.string().trim().min(2, "LGA is required."),

    city: z.string().trim().min(2, "City is required."),

    landmark: z.string().trim().optional(),

    address: z
      .string()
      .trim()
      .min(5, "Address is required."),

    bankName: z
      .string()
      .trim()
      .min(2, "Bank name is required."),

    bankCode: z
      .string()
      .trim()
      .min(2, "Bank code is required."),

    accountNumber: z
      .string()
      .regex(/^\d{10}$/, "Account number must be exactly 10 digits."),

    accountName: z
      .string()
      .trim()
      .min(3, "Account name is required."),

    executiveName: z
      .string()
      .trim()
      .min(3, "Executive name is required."),

    executiveEmail: z
      .string()
      .trim()
      .email("Invalid executive email."),

    phoneNumber: z
      .string()
      .regex(
        /^\+?[0-9]{10,15}$/,
        "Invalid phone number."
      ),

    password: z
      .string()
      .min(8, "Password must be at least 8 characters."),

    confirmPassword: z
      .string()
      .min(8, "Confirm password must be at least 8 characters."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type CreateOrganizationDto = z.infer<
  typeof createOrganizationSchema
>;

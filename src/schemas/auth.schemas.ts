import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const signupSchema = z
  .object({
    pgName: z.string().trim().min(2, "PG name is required").max(150),
    pgAddress: z.string().trim().min(3, "PG address is required").max(500),
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    gateOpeningTime: z.string().trim().optional(),
    gateClosingTime: z.string().trim().optional(),
    rentStartDay: z.number().min(1, "Day must be 1-31").max(31, "Day must be 1-31"),
    rentEndDay: z.number().min(1, "Day must be 1-31").max(31, "Day must be 1-31"),
    ownerName: z.string().trim().min(2, "Owner name is required").max(100),
    ownerEmail: z.string().trim().email("Enter a valid owner email"),
    ownerPhone: z.string().trim().min(7, "Owner phone is required").max(20),
    password: z.string().min(8, "Password must contain at least 8 characters").max(128),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    ownerLivesInPG: z.boolean(),
    securityDepositEnabled: z.boolean().optional(),
    planCode: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(32, "Invalid reset token"),
    newPassword: z.string().min(8, "Password must contain at least 8 characters").max(128),
    confirmPassword: z.string().min(8, "Confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export const signupOrganizationSchema = z
  .object({
    orgName: z.string().trim().min(2, "Organization name is required").max(150),
    firstPgName: z.string().trim().min(2, "First PG name is required").max(150),
    firstPgAddress: z.string().trim().min(3, "First PG address is required").max(500),
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    gateOpeningTime: z.string().trim().optional(),
    gateClosingTime: z.string().trim().optional(),
    rentStartDay: z.number().min(1, "Day must be 1-31").max(31, "Day must be 1-31"),
    rentEndDay: z.number().min(1, "Day must be 1-31").max(31, "Day must be 1-31"),
    ownerName: z.string().trim().min(2, "Owner name is required").max(100),
    ownerEmail: z.string().trim().email("Enter a valid owner email"),
    ownerPhone: z.string().trim().min(7, "Owner phone is required").max(20),
    password: z.string().min(8, "Password must contain at least 8 characters").max(128),
    confirmPassword: z.string().min(1, "Please confirm your password"),
    ownerLivesInPG: z.boolean(),
    securityDepositEnabled: z.boolean().optional(),
    planCode: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export type LoginFormValues = z.infer<typeof loginSchema>;
export type SignupFormValues = z.infer<typeof signupSchema>;
export type SignupOrganizationFormValues = z.infer<typeof signupOrganizationSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

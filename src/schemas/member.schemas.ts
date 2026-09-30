import { z } from "zod";

export const memberSchema = z
  .object({
    name: z.string().trim().min(2, "Member name is required").max(100),
    email: z
      .union([z.string().trim().email("Invalid email"), z.literal("")])
      .optional(),
    phone: z.string().trim().min(7, "Phone number is required").max(20),
    whatsappNumber: z
      .string()
      .trim()
      .min(7, "WhatsApp number is required")
      .max(20),
    address: z.string().trim().min(3, "Address is required"),
    roomId: z.string().min(1, "Room is required"),
    rentAmount: z.coerce.number().min(0, "Rent cannot be negative"),
    securityDepositAmount: z.coerce.number().min(0, "Security deposit cannot be negative").optional().default(0),
    securityDepositStatus: z.enum(["PENDING", "PAID"]).optional().default("PENDING"),
    aadhaarNumber: z.string().trim().optional(),
    occupationType: z.enum(["JOB", "COLLEGE", "OTHER"]),
    companyName: z.string().trim().optional(),
    jobType: z.string().trim().optional(),
    jobAddress: z.string().trim().optional(),
    collegeName: z.string().trim().optional(),
    collegeAddress: z.string().trim().optional(),
    degree: z.string().trim().optional(),
    stayType: z.enum(["DAYS", "MONTHS", "UNTIL_CHECKOUT"]),
    stayDays: z.coerce.number().int().min(1).optional(),
    stayMonths: z.coerce
      .number()
      .int()
      .refine(
        (value) => value === 1 || value === 2,
        "Stay months must be 1 or 2",
      )
      .optional(),
    dateOfBirth: z.coerce.date().optional(),
    joiningDate: z.coerce.date(),
    monthStartDate: z.coerce.date(),
  })
  .superRefine((data, ctx) => {
    if (data.joiningDate) {
      const now = new Date();
      const minJDate = new Date(now.getFullYear(), now.getMonth() - 6, 1, 0, 0, 0, 0);
      const maxJDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      const jDate = new Date(data.joiningDate);
      if (jDate < minJDate || jDate > maxJDate) {
        ctx.addIssue({
          code: "custom",
          path: ["joiningDate"],
          message: "Joining date must be within the last 6 months and cannot be a future date",
        });
      }
    }
    if (data.stayType === "DAYS" && !data.stayDays) {
      ctx.addIssue({
        code: "custom",
        path: ["stayDays"],
        message: "Stay days is required",
      });
    }
    if (data.stayType === "MONTHS" && !data.stayMonths) {
      ctx.addIssue({
        code: "custom",
        path: ["stayMonths"],
        message: "Stay months is required",
      });
    }
    if (data.occupationType === "JOB") {
      if (!data.companyName)
        ctx.addIssue({
          code: "custom",
          path: ["companyName"],
          message: "Company name is required",
        });
      if (!data.jobType)
        ctx.addIssue({
          code: "custom",
          path: ["jobType"],
          message: "Job type is required",
        });
      if (!data.jobAddress)
        ctx.addIssue({
          code: "custom",
          path: ["jobAddress"],
          message: "Job address is required",
        });
    }
    if (data.occupationType === "COLLEGE") {
      if (!data.collegeName)
        ctx.addIssue({
          code: "custom",
          path: ["collegeName"],
          message: "College name is required",
        });
      if (!data.collegeAddress)
        ctx.addIssue({
          code: "custom",
          path: ["collegeAddress"],
          message: "College address is required",
        });
      if (!data.degree)
        ctx.addIssue({
          code: "custom",
          path: ["degree"],
          message: "Degree is required",
        });
    }
  });

export type MemberFormValues = z.infer<typeof memberSchema>;

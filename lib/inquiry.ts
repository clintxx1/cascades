import { z } from "zod";

// Shared by the contact form (client) and /api/form (server) so both enforce the same rules.
export const InquirySchema = z.object({
  branch: z
    .string({
      required_error: "Please select a branch.",
    })
    .min(1)
    .max(100),
  categories: z
    .string({
      required_error: "Please select a category.",
    })
    .min(1)
    .max(100),
  name: z
    .string({
      required_error: "Please enter a name.",
    })
    .min(1)
    .max(200),
  from_email: z
    .string({
      required_error: "Please enter an email address.",
    })
    .email()
    .min(1)
    .max(254),
  contact: z
    .string({
      required_error: "Please enter a contact number.",
    })
    .min(1)
    .max(50),
  message: z
    .string({
      required_error: "Please enter add a message.",
    })
    .min(1)
    .max(5000),
});

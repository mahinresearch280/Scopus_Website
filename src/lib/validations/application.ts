import { z } from "zod";
import { optionalText, optionalUrl, requiredText } from "./common";

const motivation = z.string().trim().min(1, "Tell us why you are interested.").max(3000, "Keep your motivation under 3,000 characters.")
  .superRefine((value, ctx) => {
    if (value.split(/\s+/).filter(Boolean).length > 200) {
      ctx.addIssue({ code: "custom", message: "Keep your motivation under 200 words." });
    }
  });

export const applicationSchema = z.object({
  name: requiredText("Name", 120),
  email: z.string().trim().max(200).pipe(z.email("Enter a valid email address.")),
  phone: optionalText(40),
  institution: requiredText("Institution", 200),
  department: requiredText("Department", 160),
  academicYear: requiredText("Year of study", 80),
  projectId: z.string().min(1).max(40),
  positionId: z.string().min(1).max(40),
  skills: requiredText("Skills", 2000),
  weeklyHours: z.coerce.number().int("Enter a whole number.").min(1).max(168),
  motivation,
  githubUrl: optionalUrl,
  scholarUrl: optionalUrl,
  consent: z.literal(true, "You must agree before submitting."),
  website: z.string().max(500).optional(),
  startedAt: z.coerce.number().int().positive(),
});

export type ApplicationInput = z.input<typeof applicationSchema>;

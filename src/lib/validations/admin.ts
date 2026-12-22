import { z } from "zod";
import { Role } from "@/generated/prisma/enums";
import { SETTING_KEYS, SETTINGS, type SettingKey } from "../settings-schema";
import { mediaId, optionalEmail, optionalText, optionalUrl, requiredText } from "./common";

export const passwordField = z.string()
  .min(12, "Use at least 12 characters.")
  .max(200, "Use at most 200 characters.")
  .refine((v) => new Set(v).size >= 6, "Use a less repetitive password.");

export const emailField = z.string().trim().toLowerCase().max(200).pipe(z.email("Enter a valid email address."));

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, "Enter your password.").max(200),
});
export type LoginInput = z.input<typeof loginSchema>;

export const createUserSchema = z.object({
  name: requiredText("Name", 120),
  email: emailField,
  role: z.enum(Role),
  password: passwordField,
});
export type CreateUserInput = z.input<typeof createUserSchema>;

export const updateUserSchema = z.object({
  id: z.string().min(1),
  name: requiredText("Name", 120),
  email: emailField,
  role: z.enum(Role),
  isActive: z.boolean(),
  /** Blank keeps the current password. */
  password: z.union([z.literal(""), passwordField]),
});
export type UpdateUserInput = z.input<typeof updateUserSchema>;

export const profileSchema = z.object({ name: requiredText("Name", 120), email: emailField, currentPassword: z.string().max(200) });
export type ProfileInput = z.input<typeof profileSchema>;

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password.").max(200),
  newPassword: passwordField,
  confirmPassword: z.string(),
}).refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "The passwords do not match." });
export type ChangePasswordInput = z.input<typeof changePasswordSchema>;

function schemaFor(key: SettingKey) {
  const def = SETTINGS[key];
  switch (def.type) {
    case "image": return mediaId;
    case "url": return optionalUrl;
    case "email": return optionalEmail;
    case "switch": return z.enum(["true", "false"]);
    case "richtext": return optionalText(100_000);
    default: return def.required ? requiredText(def.label, def.max ?? 500) : optionalText(def.max ?? 500);
  }
}

export const settingsSchema = z.object(
  Object.fromEntries(SETTING_KEYS.map((k) => [k, schemaFor(k)])) as unknown as Record<SettingKey, z.ZodType<string | null, string | null | undefined>>,
);
export type SettingsInput = Record<SettingKey, string>;

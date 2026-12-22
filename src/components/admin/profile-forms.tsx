"use client";

import { useRouter } from "next/navigation";
import { FormProvider, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { changePassword, signOutOtherSessions, updateProfile } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { changePasswordSchema, profileSchema, type ChangePasswordInput, type ProfileInput } from "@/lib/validations/admin";
import { FormSection, submitWith, useZodForm } from "./form/entity-form";
import { TextField } from "./form/fields";
import { ActionButtons } from "./row-actions";

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const form = useZodForm<ProfileInput>(profileSchema, { name, email, currentPassword: "" });
  const typed = useWatch({ control: form.control, name: "email" });
  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={(e) => { e.preventDefault(); void submitWith(form, updateProfile, () => { form.reset({ ...form.getValues(), currentPassword: "" }); toast.success("Changes saved"); router.refresh(); }); }}>
        <FormSection title="Profile">
          <TextField name="name" label="Name" required autoComplete="name" />
          <TextField name="email" label="Email" type="email" required autoComplete="username" />
          {typed.trim().toLowerCase() !== email && <TextField name="currentPassword" label="Current password" type="password" autoComplete="current-password" help="Needed to change your sign-in email." />}
          <Button type="submit" className="justify-self-start" pending={form.formState.isSubmitting}>Save changes</Button>
        </FormSection>
      </form>
    </FormProvider>
  );
}

const BLANK = { currentPassword: "", newPassword: "", confirmPassword: "" };

export function PasswordForm() {
  const form = useZodForm<ChangePasswordInput>(changePasswordSchema, BLANK);
  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={(e) => { e.preventDefault(); void submitWith(form, changePassword, () => { form.reset(BLANK); toast.success("Password changed. Other devices have been signed out."); }); }}>
        <FormSection title="Password">
          <TextField name="currentPassword" label="Current password" type="password" required autoComplete="current-password" />
          <TextField name="newPassword" label="New password" type="password" required autoComplete="new-password" help="At least 12 characters." />
          <TextField name="confirmPassword" label="Repeat new password" type="password" required autoComplete="new-password" />
          <Button type="submit" className="justify-self-start" pending={form.formState.isSubmitting}>Change password</Button>
        </FormSection>
      </form>
    </FormProvider>
  );
}

export function SessionsCard({ others }: { others: number }) {
  return (
    <FormSection title="Other devices" description={others ? `You are also signed in on ${others} other ${others === 1 ? "device or browser" : "devices or browsers"}.` : "You are not signed in anywhere else."}>
      {others > 0 && <div><ActionButtons actions={[{ label: "Sign out other devices", icon: "hide", run: () => signOutOtherSessions({}), success: "Other devices signed out" }]} /></div>}
    </FormSection>
  );
}

"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { login } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginSchema, type LoginInput } from "@/lib/validations/admin";

export function LoginForm() {
  const form = useForm<LoginInput>({ resolver: zodResolver(loginSchema, undefined, { raw: true }), defaultValues: { email: "", password: "" } });
  const { errors, isSubmitting, isSubmitSuccessful } = form.formState;

  const onSubmit = form.handleSubmit(async (values) => {
    const result = await login(values).catch(() => ({ ok: false as const, error: "The server could not be reached. Try again." }));
    // A full load, so nothing cached while signed out is reused.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (result.ok) return window.location.assign("/admin");
    form.resetField("password");
    form.setError("root", { message: result.error });
  });

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="grid gap-5">
      {errors.root && <p role="alert" className="rounded-md bg-destructive/8 px-4 py-3 text-sm text-destructive">{errors.root.message}</p>}
      <div className="grid gap-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="username" autoFocus aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : undefined} {...form.register("email")} />
        {errors.email && <p id="email-error" className="text-sm text-destructive">{errors.email.message}</p>}
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">Password</Label>
        <Input id="password" type="password" autoComplete="current-password" aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? "password-error" : undefined} {...form.register("password")} />
        {errors.password && <p id="password-error" className="text-sm text-destructive">{errors.password.message}</p>}
      </div>
      <Button type="submit" size="lg" pending={isSubmitting || isSubmitSuccessful}>Sign in</Button>
    </form>
  );
}

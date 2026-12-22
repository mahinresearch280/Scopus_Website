"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner";
import { createUser, deleteUser, updateUser } from "@/actions/users";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createUserSchema, updateUserSchema, type CreateUserInput, type UpdateUserInput } from "@/lib/validations/admin";
import { submitWith, useZodForm } from "./form/entity-form";
import { SelectField, SwitchField, TextField } from "./form/fields";

const ROLES = [{ value: "ADMIN", label: "Admin: manages content and messages" }, { value: "SUPER_ADMIN", label: "Super admin: full access" }];

function Frame({ open, setOpen, trigger, title, description, children }: { open: boolean; setOpen: (o: boolean) => void; trigger: ReactNode; title: string; description: string; children: ReactNode }) {
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent><DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{description}</DialogDescription></DialogHeader>{children}</DialogContent>
    </Dialog>
  );
}

function CreateForm({ close }: { close: () => void }) {
  const router = useRouter();
  const form = useZodForm<CreateUserInput>(createUserSchema, { name: "", email: "", role: "ADMIN", password: "" });
  return (
    <FormProvider {...form}>
      <form noValidate className="grid gap-5" onSubmit={(e) => { e.preventDefault(); void submitWith(form, createUser, () => { toast.success("Admin user created"); close(); router.refresh(); }); }}>
        <TextField name="name" label="Name" required autoComplete="off" />
        <TextField name="email" label="Email" type="email" required autoComplete="off" />
        <SelectField name="role" label="Role" options={ROLES} />
        <TextField name="password" label="Temporary password" type="password" required autoComplete="new-password" help="At least 12 characters. Ask them to change it after signing in." />
        <DialogFooter><Button variant="outline" onClick={close}>Cancel</Button><Button type="submit" pending={form.formState.isSubmitting}>Create user</Button></DialogFooter>
      </form>
    </FormProvider>
  );
}

export function CreateUserButton() {
  const [open, setOpen] = useState(false);
  return <Frame open={open} setOpen={setOpen} trigger={<Button><Plus />Add admin user</Button>} title="Add admin user" description="They can sign in straight away with the password you set."><CreateForm close={() => setOpen(false)} /></Frame>;
}

interface UserRow { id: string; name: string; email: string; role: "ADMIN" | "SUPER_ADMIN"; isActive: boolean }

function EditForm({ user, isSelf, close }: { user: UserRow; isSelf: boolean; close: () => void }) {
  const router = useRouter();
  const form = useZodForm<UpdateUserInput>(updateUserSchema, { ...user, password: "" });
  return (
    <FormProvider {...form}>
      <form noValidate className="grid gap-5" onSubmit={(e) => { e.preventDefault(); void submitWith(form, updateUser, () => { toast.success("Changes saved"); close(); router.refresh(); }); }}>
        <TextField name="name" label="Name" required />
        <TextField name="email" label="Email" type="email" required />
        {!isSelf && <SelectField name="role" label="Role" options={ROLES} />}
        <TextField name="password" label="New password" type="password" autoComplete="new-password" help="Leave empty to keep the current one. Setting it signs them out everywhere." />
        {!isSelf && <SwitchField name="isActive" label="Active" help="Inactive users cannot sign in." />}
        <DialogFooter><Button variant="outline" onClick={close}>Cancel</Button><Button type="submit" pending={form.formState.isSubmitting}>Save changes</Button></DialogFooter>
      </form>
    </FormProvider>
  );
}

export function UserRowActions({ user, isSelf }: { user: UserRow; isSelf: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="flex justify-end gap-1">
      <Frame open={open} setOpen={setOpen} trigger={<Button variant="ghost" size="icon" aria-label={`Edit ${user.name}`}><Pencil /></Button>} title="Edit admin user" description={user.email}><EditForm user={user} isSelf={isSelf} close={() => setOpen(false)} /></Frame>
      <Button variant="ghost" size="icon" disabled={isSelf} aria-label={`Delete ${user.name}`} className="text-destructive" onClick={() => setConfirm(true)}><Trash2 /></Button>
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} title={`Delete ${user.name}?`} description="They will be signed out and lose access. Content they created stays, and their name remains in the activity log." confirmLabel="Delete user"
        onConfirm={async () => {
          const r = await deleteUser({ id: user.id }).catch(() => ({ ok: false as const, error: "The server could not be reached. Try again." }));
          if (r.ok) toast.success("Admin user deleted"); else toast.error(r.error);
          router.refresh();
        }} />
    </div>
  );
}

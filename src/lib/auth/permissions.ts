import type { Role } from "@/generated/prisma/enums";

export const PERMISSIONS = {
  "content:manage": ["SUPER_ADMIN", "ADMIN"],
  "messages:manage": ["SUPER_ADMIN", "ADMIN"],
  "messages:delete": ["SUPER_ADMIN"],
  "settings:manage": ["SUPER_ADMIN"],
  "users:manage": ["SUPER_ADMIN"],
  "logs:view": ["SUPER_ADMIN"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof PERMISSIONS;

export function can(role: Role, permission: Permission): boolean {
  return (PERMISSIONS[permission] as readonly Role[]).includes(role);
}

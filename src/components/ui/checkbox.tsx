"use client";

import { Check } from "lucide-react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Checkbox({ className, ...props }: ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      className={cn("grid size-4.5 shrink-0 place-items-center rounded-sm border border-input bg-card transition-colors hover:border-muted-brand data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-white", className)}
      {...props}
    >
      <CheckboxPrimitive.Indicator><Check className="size-3.5" strokeWidth={3} /></CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

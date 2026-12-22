"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner";
import { saveSettings } from "@/actions/settings";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SETTING_GROUPS, SETTING_KEYS, SETTINGS, type SettingKey } from "@/lib/settings-schema";
import { settingsSchema, type SettingsInput } from "@/lib/validations/admin";
import { FormBar, FormSection, submitWith, useZodForm } from "./form/entity-form";
import { RichTextField, SwitchField, TextareaField, TextField } from "./form/fields";
import { FileField } from "./form/file-field";

function SettingField({ name, imageMb }: { name: SettingKey; imageMb: number }) {
  const d = SETTINGS[name];
  const props = { name, label: d.label, help: d.help, required: d.required };
  switch (d.type) {
    case "image": return <div className="max-w-sm"><FileField name={name} label={d.label} help={d.help} kind="IMAGE" maxMb={imageMb} /></div>;
    case "switch": return <SwitchField {...props} on="true" off="false" />;
    case "richtext": return <RichTextField {...props} />;
    case "textarea": return <TextareaField {...props} rows={3} />;
    case "lines": return <TextareaField {...props} rows={6} />;
    case "url": return <TextField {...props} type="url" placeholder="https://" />;
    case "email": return <TextField {...props} type="email" />;
    default: return <TextField {...props} />;
  }
}

export function SettingsForm({ values, imageMb }: { values: SettingsInput; imageMb: number }) {
  const router = useRouter();
  const [tab, setTab] = useState<string>("general");
  const form = useZodForm<SettingsInput>(settingsSchema as never, values);
  const { errors, isSubmitting, isDirty } = form.formState;
  const groupHasError = (group: string) => SETTING_KEYS.some((k) => SETTINGS[k].group === group && errors[k]);

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={(e) => {
        e.preventDefault();
        void submitWith(form, saveSettings, ({ changed }) => {
          form.reset(form.getValues());
          toast.success(changed ? "Settings saved" : "Nothing had changed");
          router.refresh();
        }).then(() => {
          // Errors can be on a tab that is not showing.
          const key = SETTING_KEYS.find((k) => form.getFieldState(k).error);
          if (key) setTab(SETTINGS[key].group);
        });
      }}>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList aria-label="Settings sections">{SETTING_GROUPS.map((g) => <TabsTrigger key={g.id} value={g.id}>{g.label}{groupHasError(g.id) && <Badge variant="warning" className="ml-2">Check</Badge>}</TabsTrigger>)}</TabsList>
          {SETTING_GROUPS.map((g) => (
            <TabsContent key={g.id} value={g.id} className="mt-6 max-w-3xl">
              <FormSection title={g.label} description={g.description}>{SETTING_KEYS.filter((k) => SETTINGS[k].group === g.id).map((k) => <SettingField key={k} name={k} imageMb={imageMb} />)}</FormSection>
            </TabsContent>
          ))}
        </Tabs>
        <FormBar>
          <Button variant="outline" disabled={!isDirty || isSubmitting} onClick={() => form.reset()}>Discard changes</Button>
          <Button type="submit" pending={isSubmitting}>Save settings</Button>
        </FormBar>
      </form>
    </FormProvider>
  );
}

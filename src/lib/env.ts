import { z } from "zod";

const bool = z.enum(["true", "false", ""]).default("false").transform((v) => v === "true");

const schema = z.object({
  DATABASE_URL: z.string().min(1).default("file:./data/scopus.db"),
  SITE_URL: z.url().default("http://localhost:3000").transform((v) => v.replace(/\/+$/, "")),
  SITE_TIMEZONE: z.string().default("Asia/Dhaka"),
  APP_SECRET: z.string().min(32, "APP_SECRET must be at least 32 characters. Run `npm run setup` to generate one."),
  TRUST_PROXY: bool,
  UPLOAD_DIR: z.string().default("./storage/uploads"),
  MAX_PDF_MB: z.coerce.number().positive().default(25),
  MAX_IMAGE_MB: z.coerce.number().positive().default(5),
  MAX_VIDEO_MB: z.coerce.number().positive().max(500).default(100),
});

let cached: z.output<typeof schema> | undefined;

/** Validated on first use rather than at import, so `next build` works without production secrets. */
export function env() {
  if (!cached) {
    const parsed = schema.safeParse(process.env);
    if (!parsed.success) {
      const detail = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
      throw new Error(`Invalid environment configuration:\n${detail}`);
    }
    cached = parsed.data;
  }
  return cached;
}

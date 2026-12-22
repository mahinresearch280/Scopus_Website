import "server-only";
import { env } from "./env";

/** Size limits the admin forms show and check before uploading. The server enforces them again. */
export const uploadLimits = () => ({ pdf: env().MAX_PDF_MB, image: env().MAX_IMAGE_MB, video: env().MAX_VIDEO_MB });

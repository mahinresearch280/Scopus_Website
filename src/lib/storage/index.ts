import "server-only";
import { env } from "../env";
import { LocalStorage } from "./local";
import type { StorageDriver } from "./types";

let driver: StorageDriver | undefined;

export function storage(): StorageDriver {
  driver ??= new LocalStorage(env().UPLOAD_DIR);
  return driver;
}

import type { Readable } from "node:stream";

/**
 * Everything the app needs from file storage. To move to S3, R2 or MinIO, implement this
 * interface and return it from `storage()`; nothing else in the codebase touches the disk.
 */
export interface StorageDriver {
  put(key: string, data: Buffer, contentType: string): Promise<void>;
  /** Null when the object is missing. `range` is inclusive, as in an HTTP Range header. */
  read(key: string, range?: { start: number; end: number }): Promise<Readable | null>;
  delete(key: string): Promise<void>;
}

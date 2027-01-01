/** The Worker's own R2 bucket, for objects the app reads and deletes itself. */
export interface ObjectBucket {
  get(key: string): Promise<{ arrayBuffer(): Promise<ArrayBuffer> } | null>;
  put(
    key: string,
    body: Uint8Array,
    options: { httpMetadata: { contentType: string } }
  ): Promise<unknown>;
  delete(keys: string | string[]): Promise<void>;
}

/** Null where the app runs without the BUCKET binding. */
export function runtimeBucket(): ObjectBucket | null {
  const runtime = globalThis as typeof globalThis & {
    __CF_ENV__?: { BUCKET?: ObjectBucket };
    __env__?: { BUCKET?: ObjectBucket };
  };
  return (runtime.__CF_ENV__ ?? runtime.__env__)?.BUCKET ?? null;
}

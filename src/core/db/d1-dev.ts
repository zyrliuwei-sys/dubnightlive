import { getPlatformProxy } from 'wrangler';

export async function connectDevD1() {
  const proxy = await getPlatformProxy({
    configPath: 'wrangler.jsonc',
    envFiles: [],
    persist: false,
    remoteBindings: true,
  });
  // Keep localhost origins and development secrets separate from Worker vars.
  const runtime = globalThis as typeof globalThis & {
    __env__?: Record<string, unknown>;
  };
  const { DB, BUCKET, R2_BUCKET_NAME } = proxy.env;
  const bindings = { DB, BUCKET, R2_BUCKET_NAME };
  runtime.__env__ = bindings;
  import.meta.hot?.dispose(async () => {
    if (runtime.__env__ === bindings) delete runtime.__env__;
    await proxy.dispose();
  });
}

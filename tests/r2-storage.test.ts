import assert from 'node:assert/strict';
import { test } from 'node:test';

import { configuredR2 } from '../src/core/storage/r2';

const settings = {
  r2_use_binding: 'true',
  r2_bucket_name: 'media',
  r2_upload_path: '/uploads/',
  r2_domain: 'https://cdn.example.com/',
};

test('R2 binding writes and checks the same object and returns its CDN URL', async (t) => {
  const objects = new Map<string, Uint8Array>();
  const runtime = globalThis as typeof globalThis & { __env__?: unknown };
  const previous = runtime.__env__;
  t.after(() => {
    if (previous === undefined) delete runtime.__env__;
    else runtime.__env__ = previous;
  });
  runtime.__env__ = {
    R2_BUCKET_NAME: 'media',
    BUCKET: {
      async head(key: string) {
        return objects.has(key) ? {} : null;
      },
      async put(key: string, bytes: Uint8Array, options: unknown) {
        assert.deepEqual(options, {
          httpMetadata: {
            contentType: 'image/png',
            contentDisposition: 'inline',
          },
        });
        objects.set(key, bytes);
      },
    },
  };
  const provider = configuredR2(settings)!;
  const image = {
    key: 'photo.png',
    body: new Uint8Array([1, 2]),
    contentType: 'image/png',
  };
  assert.equal(await provider.exists(image), false);
  const result = await provider.uploadFile(image);
  assert.equal(result.success, true);
  assert.equal(result.url, 'https://cdn.example.com/uploads/photo.png');
  assert.equal(provider.getPublicUrl(image), result.url);
  assert.deepEqual(objects.get('uploads/photo.png'), image.body);
  assert.equal(await provider.exists(image), true);
  assert.equal(
    (await provider.uploadFile({ ...image, bucket: 'other' })).success,
    false
  );
  assert.throws(
    () => configuredR2({ ...settings, r2_bucket_name: 'other' }),
    /BUCKET/
  );
});

test('Binding mode fails closed and legacy S3 settings remain usable', () => {
  const credentials = { r2_access_key: 'test', r2_secret_key: 'test' };
  assert.throws(() => configuredR2({ ...settings, ...credentials }), /BUCKET/);
  assert.throws(() => configuredR2({ ...settings, r2_domain: '' }), /HTTPS/);
  assert.equal(configuredR2({}), null);
  const provider = configuredR2({
    ...credentials,
    r2_bucket_name: 'archive',
    r2_endpoint: 'https://storage.example.com',
  });
  assert.equal(
    provider?.getPublicUrl({ key: 'test' }),
    'https://storage.example.com/archive/uploads/test'
  );
});

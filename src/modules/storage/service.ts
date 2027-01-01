import { configuredR2, StorageManager } from '@/core/storage';
import { getAllConfigs } from '@/modules/config/service';

export async function isStorageConfigured(): Promise<boolean> {
  return Boolean(configuredR2(await getAllConfigs()));
}

/** An explicitly selected but unavailable binding must not write to local disk. */
export async function getStorage(): Promise<StorageManager | null> {
  const provider = configuredR2(await getAllConfigs());
  if (!provider) return null;
  const manager = new StorageManager();
  manager.addProvider(provider, true);
  return manager;
}

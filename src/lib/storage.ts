import { openDB, type DBSchema } from 'idb';

export interface StoredFile {
  id: string;
  name: string;
  type: string;
  size: number;
  updatedAt: number;
  starred: boolean;
  blob: Blob;
}

type StoredRecord = Omit<StoredFile, 'blob'> & { blob?: Blob; data?: ArrayBuffer };
const encode = async ({ blob, ...file }: StoredFile): Promise<StoredRecord> => ({
  ...file,
  data: await blob.arrayBuffer(),
});
const decode = ({ data, blob, ...file }: StoredRecord): StoredFile => ({
  ...file,
  blob: blob ?? new Blob(data ? [data] : [], { type: file.type }),
});

interface DeskDB extends DBSchema {
  files: { key: string; value: StoredRecord; indexes: { 'by-updated': number } };
  settings: { key: string; value: string };
}

const database = () =>
  openDB<DeskDB>('opendesk', 1, {
    upgrade(db) {
      db.createObjectStore('files', { keyPath: 'id' }).createIndex('by-updated', 'updatedAt');
      db.createObjectStore('settings');
    },
  });

export async function listFiles(): Promise<StoredFile[]> {
  return (await (await database()).getAll('files'))
    .map(decode)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getFile(id: string): Promise<StoredFile | undefined> {
  const file = await (await database()).get('files', id);
  return file ? decode(file) : undefined;
}

export async function putFile(file: StoredFile): Promise<void> {
  const record = await encode(file);
  await (await database()).put('files', record);
  void requestPersistence().catch(() => {
    /* Persistence is optional and must never block a completed save. */
  });
}

async function requestPersistence(): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
    const db = await database();
    if (!(await db.get('settings', 'persistence-requested'))) {
      await db.put('settings', 'true', 'persistence-requested');
      try {
        await navigator.storage.persist();
      } catch {
        /* Storage remains usable without persistence. */
      }
    }
  }
}

export async function removeFile(id: string): Promise<void> {
  await (await database()).delete('files', id);
}

export async function getSetting(key: string): Promise<string | undefined> {
  return (await database()).get('settings', key);
}

export async function putSetting(key: string, value: string): Promise<void> {
  await (await database()).put('settings', value, key);
}

export function createTextFile(name = 'Untitled document.txt'): StoredFile {
  const blob = new Blob([''], { type: 'text/plain' });
  return {
    id: crypto.randomUUID(),
    name,
    type: 'text/plain',
    size: blob.size,
    updatedAt: Date.now(),
    starred: false,
    blob,
  };
}

export async function importFiles(files: FileList | File[]): Promise<StoredFile[]> {
  const stored = Array.from(files).map((file) => ({
    id: crypto.randomUUID(),
    name: file.name,
    type: file.type || 'application/octet-stream',
    size: file.size,
    updatedAt: Date.now(),
    starred: false,
    blob: file as Blob,
  }));
  await Promise.all(stored.map(putFile));
  return stored;
}

export function downloadFile(file: StoredFile): void {
  const url = URL.createObjectURL(file.blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = file.name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

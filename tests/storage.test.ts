import { describe, expect, it } from 'vitest';
import {
  createTextFile,
  getFile,
  getSetting,
  listFiles,
  putFile,
  putSetting,
  removeFile,
} from '../src/lib/storage';

describe('local storage', () => {
  it('round-trips files, sorts by newest, deletes and persists settings', async () => {
    const first = { ...createTextFile('first.txt'), updatedAt: 10 };
    const second = { ...createTextFile('second.txt'), updatedAt: 20 };
    expect(first.id).not.toBe(second.id);
    await putFile(first);
    await putFile(second);
    expect((await getFile(first.id))?.name).toBe('first.txt');
    expect((await listFiles()).map((item) => item.id)).toEqual([second.id, first.id]);
    await removeFile(first.id);
    expect(await getFile(first.id)).toBeUndefined();
    await putSetting('theme-test', 'dark');
    expect(await getSetting('theme-test')).toBe('dark');
    await removeFile(second.id);
  });
});

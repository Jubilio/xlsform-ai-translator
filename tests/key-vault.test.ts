import { afterEach, expect, it, vi } from "vitest";
import { deleteSavedKey, hasSavedKey, saveKey, unlockKey } from "../src/services/key-vault";

afterEach(() => vi.unstubAllGlobals());

it("stores ciphertext only, rejects wrong passwords and deletes the copy", async () => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: data.get.bind(data), setItem: data.set.bind(data), removeItem: data.delete.bind(data)
  });
  const password = "unique local password";
  const value = "example-key";
  await expect(saveKey(value, "short")).rejects.toThrow();
  await saveKey(value, password);
  expect(hasSavedKey()).toBe(true);
  const stored = [...data.values()].join();
  expect(stored).not.toContain(value);
  expect(stored).not.toContain(password);
  await expect(unlockKey("wrong")).rejects.toThrow();
  await expect(unlockKey(password)).resolves.toBe(value);
  deleteSavedKey();
  expect(hasSavedKey()).toBe(false);
});

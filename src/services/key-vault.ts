const slot = "xlsform-openai-v1";
export const hasSavedKey = () => Boolean(localStorage.getItem(slot));
export const deleteSavedKey = () => localStorage.removeItem(slot);

async function derive(password: string, salt: BufferSource) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", iterations: 600000, salt },
    material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function saveKey(value: string, password: string) {
  if (!value.trim() || password.trim().length < 12 || password.trim() === value.trim()) throw Error();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await derive(password, salt);
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(value.trim()));
  if (hasSavedKey()) throw Error();
  localStorage.setItem(slot, JSON.stringify({ salt: [...salt], iv: [...iv], data: [...new Uint8Array(data)] }));
}

export async function unlockKey(password: string) {
  const { salt, iv, data } = JSON.parse(localStorage.getItem(slot) || "{}");
  const key = await derive(password, new Uint8Array(salt));
  const clear = await crypto.subtle.decrypt({ name: "AES-GCM", iv: new Uint8Array(iv) }, key, new Uint8Array(data));
  return new TextDecoder().decode(clear);
}

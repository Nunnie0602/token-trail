const encoder = new TextEncoder();

/** A keyed hash, so an address cannot be found by hashing all addresses. */
export async function hashSource(address: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(salt),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const hash = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(address)));
  return Array.from(hash, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Compares without revealing through its timing how much of the token was right. */
export async function isAdmin(header: string | null, token: string): Promise<boolean> {
  const digest = (text: string) => crypto.subtle.digest("SHA-256", encoder.encode(text));
  const [given, expected] = await Promise.all([digest(header ?? ""), digest(`Bearer ${token}`)]);
  return crypto.subtle.timingSafeEqual(given, expected);
}

// The pre-calculated SHA-256 hash of the password "*michiyray*"
export const CORRECT_PASSWORD_HASH = '962172a8b911a05f6b1d916a99bd5cefb485bc45902edcc4098d5d606f40ebf4';

/**
 * Hashes a string using the SHA-256 algorithm.
 * @param input The string to hash.
 * @returns A promise that resolves to the hex-encoded hash string.
 */
async function hashString(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

/**
 * Checks if a given plaintext password matches the correct, pre-defined password.
 * @param plainTextPassword The password entered by the user.
 * @returns A promise that resolves to true if the password is correct, false otherwise.
 */
export async function verifyPassword(plainTextPassword: string): Promise<boolean> {
  const hashedInput = await hashString(plainTextPassword);
  return hashedInput === CORRECT_PASSWORD_HASH;
}
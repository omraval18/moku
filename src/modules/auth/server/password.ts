import "server-only";
import {
  createHash,
  randomBytes,
  type ScryptOptions,
  scrypt,
  timingSafeEqual,
} from "node:crypto";

const options: ScryptOptions = { N: 2 ** 15, r: 8, p: 3, maxmem: 2 ** 26 };

const derive = (password: string, salt: Buffer) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, 32, options, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `${salt.toString("base64")}.${key.toString("base64")}`;
}

const nobody = `${Buffer.alloc(16).toString("base64")}.${Buffer.alloc(32).toString("base64")}`;

/** Without a stored hash it takes just as long, so nobody learns which emails exist. */
export async function isPassword(password: string, stored = nobody) {
  const [salt, key] = stored
    .split(".")
    .map((part) => Buffer.from(part, "base64"));
  const isSame = timingSafeEqual(await derive(password, salt), key);
  return isSame && stored !== nobody;
}

export const digest = (text: string) =>
  createHash("sha256").update(text).digest("hex");

export const isSameText = (a: string, b: string) =>
  timingSafeEqual(Buffer.from(digest(a)), Buffer.from(digest(b)));

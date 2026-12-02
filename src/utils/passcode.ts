/**
 * 访问密码门禁与本地安全存储工具
 *
 * 【如何修改默认初始密码】
 * 1. 本应用使用加盐 SHA-256 哈希值校验密码，源码与界面中均不保留明文密码。
 * 2. 盐值前缀固定为 PASSCODE_SALT（"xiaoju.gate.v1:"）。
 * 3. 如需在代码中更换默认初始密码，请用任意 SHA-256 工具计算：
 *      SHA256("xiaoju.gate.v1:" + 你的新密码)
 *    （例如在终端运行：
 *      node -e "console.log(require('crypto').createHash('sha256').update('xiaoju.gate.v1:新密码').digest('hex'))"
 *    ）
 *    然后将下方 DEFAULT_PASSCODE_HASH 替换为生成的 64 位小写十六进制哈希字符串即可。
 * 4. 解锁后也可直接在页面右上角点击「改密」按钮在线修改密码，新密码的哈希值仅保存在当前浏览器的 localStorage 中。
 */

const PASSCODE_SALT = "xiaoju.gate.v1:";

// 默认初始密码的加盐 SHA-256 哈希值（严禁在此处以明文注释写出具体密码）
const DEFAULT_PASSCODE_HASH =
  "ad7c772c19864539a51facfd87c67e5ec375d5e8ffaa91eab8ab4ba05d842864";

const CUSTOM_HASH_STORAGE_KEY = "xiaoju.passcode_hash.v1";
const UNLOCK_STATE_STORAGE_KEY = "xiaoju.unlock.v1";

interface StoredUnlockRecord {
  unlocked: true;
  digestTag: string;
  unlockedAt: number;
}

// 纯 TypeScript SHA-256 回退实现（确保在非 HTTPS 本地环境无法调用 crypto.subtle 时也能稳定校验）
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256FallbackHex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;

  const view = new DataView(buf.buffer);
  const highBits = Math.floor(bitLen / 0x100000000);
  const lowBits = bitLen >>> 0;
  view.setUint32(paddedLen - 8, highBits, false);
  view.setUint32(paddedLen - 4, lowBits, false);

  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);
  const rotr = (n: number, bits: number) => (n >>> bits) | (n << (32 - bits));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }

  return Array.from(h)
    .map((val) => val.toString(16).padStart(8, "0"))
    .join("");
}

export async function hashPasscode(raw: string): Promise<string> {
  const payload = `${PASSCODE_SALT}${raw}`;
  try {
    if (typeof window !== "undefined" && window.crypto?.subtle) {
      const encoded = new TextEncoder().encode(payload);
      const digest = await window.crypto.subtle.digest("SHA-256", encoded);
      return Array.from(new Uint8Array(digest))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch {
    // Fall back to deterministic pure-TS SHA-256
  }
  return sha256FallbackHex(payload);
}

function getActivePasscodeHash(): string {
  try {
    const custom = window.localStorage.getItem(CUSTOM_HASH_STORAGE_KEY);
    if (custom && /^[0-9a-f]{64}$/.test(custom)) {
      return custom;
    }
  } catch {
    // Ignore storage restrictions in private/incognito modes
  }
  return DEFAULT_PASSCODE_HASH;
}

export function hasCustomPasscode(): boolean {
  try {
    const custom = window.localStorage.getItem(CUSTOM_HASH_STORAGE_KEY);
    return Boolean(custom && /^[0-9a-f]{64}$/.test(custom));
  } catch {
    return false;
  }
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyPasscode(candidate: string): Promise<boolean> {
  const trimmed = candidate.trim();
  if (!trimmed) return false;
  const candidateHash = await hashPasscode(trimmed);
  const targetHash = getActivePasscodeHash();
  return constantTimeEqual(candidateHash, targetHash);
}

export function loadUnlockState(): boolean {
  try {
    const raw = window.localStorage.getItem(UNLOCK_STATE_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<StoredUnlockRecord> | null;
    if (!parsed || parsed.unlocked !== true) return false;
    const expectedTag = getActivePasscodeHash().slice(0, 12);
    return parsed.digestTag === expectedTag;
  } catch {
    return false;
  }
}

export function saveUnlockState(): void {
  try {
    const record: StoredUnlockRecord = {
      unlocked: true,
      digestTag: getActivePasscodeHash().slice(0, 12),
      unlockedAt: Date.now(),
    };
    window.localStorage.setItem(UNLOCK_STATE_STORAGE_KEY, JSON.stringify(record));
  } catch {
    // Session still remains unlocked in memory if storage is unavailable
  }
}

export function clearUnlockState(): void {
  try {
    window.localStorage.removeItem(UNLOCK_STATE_STORAGE_KEY);
  } catch {
    // Ignore storage restrictions
  }
}

export async function updateCustomPasscode(
  currentPasscode: string,
  nextPasscode: string,
): Promise<{ ok: boolean; error?: string }> {
  const validCurrent = await verifyPasscode(currentPasscode);
  if (!validCurrent) {
    return { ok: false, error: "当前密码不正确" };
  }
  const cleanNext = nextPasscode.trim();
  if (cleanNext.length < 4) {
    return { ok: false, error: "新密码至少需要 4 位字符" };
  }
  const nextHash = await hashPasscode(cleanNext);
  try {
    window.localStorage.setItem(CUSTOM_HASH_STORAGE_KEY, nextHash);
    const record: StoredUnlockRecord = {
      unlocked: true,
      digestTag: nextHash.slice(0, 12),
      unlockedAt: Date.now(),
    };
    window.localStorage.setItem(UNLOCK_STATE_STORAGE_KEY, JSON.stringify(record));
    return { ok: true };
  } catch {
    return { ok: false, error: "浏览器禁用了本地存储，无法保存自定义密码" };
  }
}

export function resetToDefaultPasscode(): boolean {
  try {
    window.localStorage.removeItem(CUSTOM_HASH_STORAGE_KEY);
    saveUnlockState();
    return true;
  } catch {
    return false;
  }
}

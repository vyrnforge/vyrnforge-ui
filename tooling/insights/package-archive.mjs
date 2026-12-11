import { createHash } from 'node:crypto';
import { gunzipSync, gzipSync, brotliCompressSync, constants } from 'node:zlib';
import { TextDecoder } from 'node:util';

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export const compression = Object.freeze({ gzipLevel: 9, brotliQuality: 11, brotliMode: 'generic' });
export function byteCounts(bytes) {
  return {
    bytes: bytes.length, sha256: sha256(bytes),
    gzipBytes: gzipSync(bytes, { level: compression.gzipLevel }).length,
    brotliBytes: brotliCompressSync(bytes, { params: {
      [constants.BROTLI_PARAM_QUALITY]: compression.brotliQuality,
      [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_GENERIC,
    } }).length,
  };
}

const decoder = new TextDecoder('utf-8', { fatal: true });
const zero = buffer => buffer.every(value => value === 0);
function field(buffer) {
  const end = buffer.indexOf(0);
  if (end !== -1 && !zero(buffer.subarray(end))) throw new Error('Invalid tar text field');
  return decoder.decode(end < 0 ? buffer : buffer.subarray(0, end));
}
function octal(buffer) {
  const text = buffer.toString('ascii').replaceAll('\0', ' ').trim();
  if (!/^[0-7]+$/u.test(text)) throw new Error('Unsupported tar numeric field');
  const n = Number.parseInt(text, 8);
  if (!Number.isSafeInteger(n)) throw new Error('Tar size overflow');
  return n;
}
function safeName(name, directory) {
  const normalized = directory && name.endsWith('/') ? name.slice(0, -1) : name;
  if (!normalized || normalized.includes('\\') || [...normalized].some(character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127) ||
      normalized.split('/').some(part => !part || part === '.' || part === '..' || part.includes(':')) ||
      (normalized !== 'package' && !normalized.startsWith('package/')) ||
      (!directory && normalized === 'package')) throw new Error('Unsafe tar path');
  return normalized;
}
// npm's local PAX records can supply long paths. Fail closed on unsupported
// metadata overrides (including links, sparse files and alternate sizes).
function paxPath(data) {
  let result = null;
  let offset = 0;
  const seen = new Set();
  while (offset < data.length) {
    const space = data.indexOf(32, offset);
    if (space < 0) throw new Error('Malformed PAX record');
    const digits = data.subarray(offset, space).toString('ascii');
    if (!/^[1-9]\d*$/u.test(digits)) throw new Error('Malformed PAX length');
    const length = Number(digits);
    const end = offset + length;
    if (!Number.isSafeInteger(end) || end > data.length || end <= space + 2 || data[end - 1] !== 10) {
      throw new Error('Malformed PAX length');
    }
    const entry = decoder.decode(data.subarray(space + 1, end - 1));
    const equals = entry.indexOf('=');
    const key = entry.slice(0, equals);
    if (equals < 1 || seen.has(key)) throw new Error('Invalid PAX key');
    seen.add(key);
    if (key === 'path') result = entry.slice(equals + 1);
    else if (!['mtime', 'atime', 'ctime', 'uid', 'gid', 'uname', 'gname', 'comment', 'charset'].includes(key)) {
      throw new Error('Unsupported PAX metadata');
    }
    offset = end;
  }
  return result;
}

// No extraction: only bounded, validated regular payloads are returned.
export function readPackageArchive(tarball) {
  const archive = gunzipSync(tarball, { maxOutputLength: 512 * 1024 * 1024 });
  const files = new Map();
  const seen = new Map();
  let offset = 0;
  let pending = false;
  let override = null;
  let ended = false;
  while (offset + 512 <= archive.length) {
    const header = archive.subarray(offset, offset + 512);
    offset += 512;
    if (zero(header)) {
      if (pending || offset + 512 > archive.length || !zero(archive.subarray(offset))) {
        throw new Error('Invalid tar termination');
      }
      ended = true;
      break;
    }
    const checksum = header.reduce((sum, value, index) => sum + (index >= 148 && index < 156 ? 32 : value), 0);
    if (checksum !== octal(header.subarray(148, 156))) throw new Error('Invalid tar checksum');
    if (field(header.subarray(257, 263)).trim() !== 'ustar') throw new Error('Unsupported tar format');
    const size = octal(header.subarray(124, 136));
    const type = header[156];
    const prefix = field(header.subarray(345, 500));
    const name = (prefix ? prefix + '/' : '') + field(header.subarray(0, 100));
    const end = offset + size;
    const padded = offset + Math.ceil(size / 512) * 512;
    if (padded > archive.length || !zero(archive.subarray(end, padded))) throw new Error('Truncated or malformed tar payload');
    const payload = archive.subarray(offset, end);
    offset = padded;
    if (type === 120) {
      if (pending) throw new Error('Consecutive PAX records');
      override = paxPath(payload);
      pending = true;
      continue;
    }
    if (![0, 48, 53].includes(type) || !zero(header.subarray(157, 257))) throw new Error('Unsupported tar entry type');
    const directory = type === 53;
    const normalized = safeName(override ?? name, directory);
    pending = false;
    override = null;
    if (seen.has(normalized) || directory && size !== 0) throw new Error('Duplicate or invalid tar entry');
    seen.set(normalized, directory);
    if (!directory) files.set(normalized.slice('package/'.length), payload);
  }
  if (!ended || archive.length % 512 !== 0 || !files.has('package.json')) throw new Error('Incomplete package archive');
  for (const name of seen.keys()) {
    const parts = name.split('/');
    for (let i = 1; i < parts.length; i++) {
      if (seen.get(parts.slice(0, i).join('/')) === false) throw new Error('Tar file used as directory');
    }
  }
  return { archiveBytes: archive.length, tarballBytes: tarball.length, tarballSha256: sha256(tarball), files };
}

export function classifyPackageFile(file) {
  if (/\.(?:d\.ts|d\.mts|d\.cts)$/iu.test(file)) return 'declarations';
  if (/\.map$/iu.test(file)) return 'sourceMaps';
  if (/\.[cm]?js$/iu.test(file)) return 'javascript';
  if (/\.css$/iu.test(file)) return 'css';
  if (/\.(?:svg|png|jpe?g|gif|webp|avif|ico|woff2?|ttf|otf|eot|wasm)$/iu.test(file)) return 'assets';
  return 'other';
}

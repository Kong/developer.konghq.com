import { gunzipSync } from "node:zlib";

const BLOCK_SIZE = 512;

export type TarEntry = {
  path: string;
  type: string;
  mode: number;
  content: Buffer;
};

function readString(buffer: Buffer, start: number, length: number): string {
  const field = buffer.subarray(start, start + length);
  const end = field.indexOf(0);
  return field.subarray(0, end === -1 ? length : end).toString("utf8");
}

function readOctal(buffer: Buffer, start: number, length: number): number {
  return parseInt(readString(buffer, start, length).trim() || "0", 8);
}

export function readTarGz(gzipBytes: Buffer): TarEntry[] {
  const tar = gunzipSync(gzipBytes);
  const entries: TarEntry[] = [];
  let offset = 0;

  while (offset + BLOCK_SIZE <= tar.length) {
    const header = tar.subarray(offset, offset + BLOCK_SIZE);
    if (header.every((byte) => byte === 0)) break;

    const name = readString(header, 0, 100);
    const prefix = readString(header, 345, 155);
    const size = readOctal(header, 124, 12);
    const dataStart = offset + BLOCK_SIZE;

    entries.push({
      path: prefix ? `${prefix}/${name}` : name,
      type: readString(header, 156, 1) || "0",
      mode: readOctal(header, 100, 8),
      content: tar.subarray(dataStart, dataStart + size),
    });

    offset = dataStart + Math.ceil(size / BLOCK_SIZE) * BLOCK_SIZE;
  }

  return entries;
}

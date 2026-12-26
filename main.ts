// Wordless Standoff: Robot Vacuum vs. One Stubborn Sock
// Copies the bundled picture to /output/entry.png after checking it is a
// whole PNG within the gate limits (<= 1 MiB, <= 1024x1024).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const here = dirname(fileURLToPath(import.meta.url));
const picture = readFileSync(join(here, "entry.png"));

if (picture.length === 0 || picture.length > MAX_BYTES) {
  throw new Error(`entry.png is ${picture.length} bytes, gate allows 1..${MAX_BYTES}`);
}
for (let i = 0; i < PNG_SIGNATURE.length; i++) {
  if (picture[i] !== PNG_SIGNATURE[i]) {
    throw new Error("entry.png does not start with the PNG signature");
  }
}

// IHDR is the first chunk: width and height are big-endian uint32s at
// bytes 16..24. The gate caps each side at 1024 pixels.
if (picture.length < 33) {
  throw new Error(
    `entry.png is ${picture.length} bytes, too short to hold a PNG signature and IHDR chunk (need at least 33)`,
  );
}
if (picture.subarray(12, 16).toString("ascii") !== "IHDR") {
  throw new Error("entry.png first chunk is not IHDR, so its dimensions cannot be trusted");
}
const width = picture.readUInt32BE(16);
const height = picture.readUInt32BE(20);
if (width === 0 || height === 0 || width > 1024 || height > 1024) {
  throw new Error(`entry.png is ${width}x${height}, gate allows at most 1024x1024`);
}
// A whole PNG ends with the IEND chunk type; a truncated file would not.
if (picture.subarray(picture.length - 8, picture.length - 4).toString("ascii") !== "IEND") {
  throw new Error("entry.png has no IEND trailer, so it is not a whole PNG");
}

// The first local run failed with ENOENT because /output did not exist
// yet, so create it (a no-op when the grader already provides it).
mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.png", picture);

// Read the result back so a short or torn write cannot pass silently;
// the two grader runs must produce byte-identical output.
const written = readFileSync("/output/entry.png");
if (!written.equals(picture)) {
  throw new Error("written /output/entry.png differs from the bundled picture");
}
console.log(`wrote /output/entry.png (${picture.length} bytes, ${width}x${height})`);

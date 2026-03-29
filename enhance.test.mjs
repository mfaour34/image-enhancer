import { parseArgs, collectFiles, enhance, SUPPORTED } from "./enhance.mjs";
import sharp from "sharp";
import fs from "fs";
import path from "path";
import os from "os";

let tmpDir;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "enhance-test-"));
});

afterEach(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

// ── Helper: create a small test image ──────────────────────────
async function createTestImage(dir, name = "test.png") {
  const filePath = path.join(dir, name);
  await sharp({ create: { width: 100, height: 100, channels: 3, background: { r: 255, g: 128, b: 0 } } })
    .png()
    .toFile(filePath);
  return filePath;
}

// ── parseArgs ──────────────────────────────────────────────────
describe("parseArgs", () => {
  test("parses a single input file", () => {
    const result = parseArgs(["photo.jpg"]);
    expect(result.inputs).toEqual(["photo.jpg"]);
    expect(result.suffix).toBe("_enhanced");
    expect(result.outputDir).toBeNull();
  });

  test("parses --output and --suffix flags", () => {
    const result = parseArgs(["img.png", "--output", "./out", "--suffix", "_sharp"]);
    expect(result.inputs).toEqual(["img.png"]);
    expect(result.outputDir).toBe("./out");
    expect(result.suffix).toBe("_sharp");
  });

  test("parses short flags -o and -s", () => {
    const result = parseArgs(["img.png", "-o", "./out", "-s", "_v2"]);
    expect(result.outputDir).toBe("./out");
    expect(result.suffix).toBe("_v2");
  });

  test("parses multiple inputs", () => {
    const result = parseArgs(["a.png", "b.jpg"]);
    expect(result.inputs).toEqual(["a.png", "b.jpg"]);
  });
});

// ── SUPPORTED ──────────────────────────────────────────────────
describe("SUPPORTED", () => {
  test("includes .png, .jpg, .jpeg", () => {
    expect(SUPPORTED.has(".png")).toBe(true);
    expect(SUPPORTED.has(".jpg")).toBe(true);
    expect(SUPPORTED.has(".jpeg")).toBe(true);
  });

  test("excludes unsupported formats", () => {
    expect(SUPPORTED.has(".gif")).toBe(false);
    expect(SUPPORTED.has(".bmp")).toBe(false);
  });
});

// ── collectFiles ───────────────────────────────────────────────
describe("collectFiles", () => {
  test("returns a single supported file", async () => {
    const filePath = await createTestImage(tmpDir);
    const files = collectFiles(filePath);
    expect(files).toEqual([filePath]);
  });

  test("returns empty array for unsupported file", () => {
    const filePath = path.join(tmpDir, "file.txt");
    fs.writeFileSync(filePath, "hello");
    expect(collectFiles(filePath)).toEqual([]);
  });

  test("collects supported files from a directory", async () => {
    await createTestImage(tmpDir, "a.png");
    await createTestImage(tmpDir, "b.jpg");
    fs.writeFileSync(path.join(tmpDir, "c.txt"), "skip");
    const files = collectFiles(tmpDir);
    expect(files).toHaveLength(2);
    expect(files.every((f) => f.endsWith(".png") || f.endsWith(".jpg"))).toBe(true);
  });
});

// ── enhance ────────────────────────────────────────────────────
describe("enhance", () => {
  test("creates an enhanced output file", async () => {
    const inputFile = await createTestImage(tmpDir);
    const outFile = await enhance(inputFile, tmpDir, "_enhanced");
    expect(fs.existsSync(outFile)).toBe(true);
    expect(outFile).toContain("_enhanced");
  });

  test("preserves image dimensions", async () => {
    const inputFile = await createTestImage(tmpDir);
    const outFile = await enhance(inputFile, tmpDir, "_enhanced");
    const originalMeta = await sharp(inputFile).metadata();
    const enhancedMeta = await sharp(outFile).metadata();
    expect(enhancedMeta.width).toBe(originalMeta.width);
    expect(enhancedMeta.height).toBe(originalMeta.height);
  });

  test("creates output directory if it doesn't exist", async () => {
    const inputFile = await createTestImage(tmpDir);
    const outDir = path.join(tmpDir, "nested", "output");
    const outFile = await enhance(inputFile, outDir, "_enhanced");
    expect(fs.existsSync(outFile)).toBe(true);
  });

  test("works with custom suffix", async () => {
    const inputFile = await createTestImage(tmpDir);
    const outFile = await enhance(inputFile, tmpDir, "_sharp");
    expect(path.basename(outFile)).toBe("test_sharp.png");
  });
});

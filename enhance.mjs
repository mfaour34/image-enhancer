#!/usr/bin/env node
import sharp from "sharp";
import path from "path";
import fs from "fs";

// ── Configuration ──────────────────────────────────────────────
const SHARPEN = { sigma: 0.8, m1: 0.5, m2: 0.3 }; // gentle unsharp mask

// ── Helpers ────────────────────────────────────────────────────
const SUPPORTED = new Set([".png", ".jpg", ".jpeg"]);

function usage() {
  console.log(`
Usage:  node enhance.mjs <file-or-folder> [--output <dir>] [--suffix <text>]

Options:
  --output, -o   Output directory (default: same as source)
  --suffix, -s   Filename suffix (default: "_enhanced")

Examples:
  node enhance.mjs photo.jpg
  node enhance.mjs ./photos --output ./enhanced
  node enhance.mjs pic.png --suffix _sharp
`);
  process.exit(0);
}

function parseArgs(args) {
  const parsed = { inputs: [], outputDir: null, suffix: "_enhanced" };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "--help" || a === "-h") usage();
    else if (a === "--output" || a === "-o") parsed.outputDir = args[++i];
    else if (a === "--suffix" || a === "-s") parsed.suffix = args[++i];
    else parsed.inputs.push(a);
  }
  if (parsed.inputs.length === 0) usage();
  return parsed;
}

function collectFiles(inputPath) {
  const stat = fs.statSync(inputPath);
  if (stat.isFile()) {
    const ext = path.extname(inputPath).toLowerCase();
    return SUPPORTED.has(ext) ? [inputPath] : [];
  }
  if (stat.isDirectory()) {
    return fs
      .readdirSync(inputPath)
      .filter((f) => SUPPORTED.has(path.extname(f).toLowerCase()))
      .map((f) => path.join(inputPath, f));
  }
  return [];
}

// ── Core enhancement pipeline ──────────────────────────────────
async function enhance(inputFile, outputDir, suffix) {
  const ext = path.extname(inputFile);
  const base = path.basename(inputFile, ext);
  const dir = outputDir || path.dirname(inputFile);

  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const outFile = path.join(dir, `${base}${suffix}${ext}`);

  await sharp(inputFile)
    .sharpen(SHARPEN.sigma, SHARPEN.m1, SHARPEN.m2) // 1. gentle sharpen
    .linear(1.05, -5)                      // 2. subtle contrast boost (gain, offset)
    .modulate({ brightness: 1.01, saturation: 1.05 }) // 3. tiny vibrance bump
    .toFile(outFile);

  return outFile;
}

export { parseArgs, collectFiles, enhance, SUPPORTED };

// ── Main ───────────────────────────────────────────────────────
const isMain = process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isMain) {
  const { inputs, outputDir, suffix } = parseArgs(process.argv.slice(2));

  const files = inputs.flatMap(collectFiles);

  if (files.length === 0) {
    console.error("No PNG or JPEG files found.");
    process.exit(1);
  }

  console.log(`Enhancing ${files.length} image(s)...\n`);

  let ok = 0;
  for (const file of files) {
    try {
      const out = await enhance(file, outputDir, suffix);
      console.log(`  ✓ ${path.basename(file)} → ${path.basename(out)}`);
      ok++;
    } catch (err) {
      console.error(`  ✗ ${path.basename(file)}: ${err.message}`);
    }
  }

  console.log(`\nDone. ${ok}/${files.length} image(s) enhanced.`);
}

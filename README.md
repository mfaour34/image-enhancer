# Image Enhancer

A simple Node.js CLI tool that sharpens and enhances PNG and JPEG images without affecting resolution.

## What it does

Applies a subtle enhancement pipeline to each image:

1. **Sharpen** — gentle unsharp mask for crisper details
2. **Contrast** — subtle linear contrast boost
3. **Vibrance** — slight brightness and saturation bump

Originals are never modified. Enhanced copies are saved with a configurable suffix.

## Requirements

- Node.js 18+

## Setup

```bash
git clone https://github.com/mfaour34/image-enhancer.git
cd image-enhancer
npm install
```

## Usage

```bash
# Single image
node enhance.mjs photo.jpg

# Whole folder
node enhance.mjs ./photos

# Custom output directory
node enhance.mjs ./photos --output ./enhanced

# Custom suffix (default: _enhanced)
node enhance.mjs pic.png --suffix _sharp
```

## Options

| Flag | Description | Default |
|------|-------------|---------|
| `--output`, `-o` | Output directory | Same as source |
| `--suffix`, `-s` | Filename suffix | `_enhanced` |
| `--help`, `-h` | Show usage info | |

## Supported formats

- PNG
- JPEG / JPG

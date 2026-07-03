import { spawnSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"

const rootDir = process.cwd()

const defaultAudioDir = path.join(rootDir, "public/static/audio-compressed")
const defaultBucket = "zenmedia"
const defaultPrefix = "audio"

const contentTypes = {
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".flac": "audio/flac",
}

function printUsage() {
  console.log(`
Usage:
  bun scripts/upload-r2-audio.mjs [options]

Options:
  --dir <path>       Local audio directory. Default: public/static/audio-compressed
  --bucket <name>    R2 bucket name. Default: zenmedia
  --prefix <prefix>  R2 object prefix. Default: audio
  --dry-run          Print upload plan only, without uploading.
  --help, -h         Show help.

Examples:
  bun scripts/upload-r2-audio.mjs
  bun scripts/upload-r2-audio.mjs --dir public/static/audio-compressed --bucket zenmedia --prefix audio
  bun scripts/upload-r2-audio.mjs --dry-run
`)
}

function parseArgs(argv) {
  const args = {
    dir: defaultAudioDir,
    bucket: process.env.R2_AUDIO_BUCKET || defaultBucket,
    prefix: process.env.R2_AUDIO_PREFIX || defaultPrefix,
    dryRun: false,
  }

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index]

    if (arg === "--dir") {
      args.dir = path.resolve(rootDir, argv[index + 1] || "")
      index += 1
      continue
    }

    if (arg === "--bucket") {
      args.bucket = argv[index + 1] || args.bucket
      index += 1
      continue
    }

    if (arg === "--prefix") {
      args.prefix = argv[index + 1] || args.prefix
      index += 1
      continue
    }

    if (arg === "--dry-run") {
      args.dryRun = true
      continue
    }

    if (arg === "--help" || arg === "-h") {
      printUsage()
      process.exit(0)
    }

    throw new Error(`Unknown argument: ${arg}`)
  }

  args.prefix = String(args.prefix || "").replace(/^\/+|\/+$/g, "")

  return args
}

function getAudioFiles(dir) {
  if (!fs.existsSync(dir)) {
    throw new Error(`Audio directory does not exist: ${dir}`)
  }

  const files = []

  function walk(currentDir) {
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      const fullPath = path.join(currentDir, entry.name)

      if (entry.isDirectory()) {
        walk(fullPath)
        continue
      }

      if (!entry.isFile()) continue

      const ext = path.extname(entry.name).toLowerCase()
      if (contentTypes[ext]) {
        files.push(fullPath)
      }
    }
  }

  walk(dir)

  return files.sort((a, b) => a.localeCompare(b))
}

function getR2Key({ dir, prefix, filePath }) {
  const relativePath = path.relative(dir, filePath).split(path.sep).join("/")
  return [prefix, relativePath].filter(Boolean).join("/")
}

function getContentType(filePath) {
  const ext = path.extname(filePath).toLowerCase()
  return contentTypes[ext] || "application/octet-stream"
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(2)} KB`
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(2)} MB`
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`
}

function runCommand(command, args) {
  return spawnSync(command, args, {
    cwd: rootDir,
    encoding: "utf8",
    stdio: "pipe",
  })
}

function runWranglerR2Put({ bucket, key, filePath, contentType }) {
  const objectPath = `${bucket}/${key}`

  const wranglerArgs = [
    "r2",
    "object",
    "put",
    objectPath,
    "--remote",
    "--file",
    filePath,
    "--content-type",
    contentType,
    "--cache-control",
    "public, max-age=31536000, immutable",
  ]

  let result = runCommand("wrangler", wranglerArgs)

  if (result.error?.code === "ENOENT") {
    result = runCommand("bunx", ["wrangler", ...wranglerArgs])
  }

  if (result.status !== 0) {
    throw new Error(
      [
        `Wrangler R2 upload failed: ${objectPath}`,
        result.stdout?.trim(),
        result.stderr?.trim(),
      ]
        .filter(Boolean)
        .join("\n")
    )
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2))
  const files = getAudioFiles(args.dir)

  if (files.length === 0) {
    console.log(`No audio files found in: ${args.dir}`)
    return
  }

  const totalBytes = files.reduce((sum, filePath) => sum + fs.statSync(filePath).size, 0)

  console.log("R2 audio upload")
  console.log(`Local dir: ${path.relative(rootDir, args.dir)}`)
  console.log(`Bucket: ${args.bucket}`)
  console.log(`Prefix: ${args.prefix || "(none)"}`)
  console.log(`Files: ${files.length}`)
  console.log(`Total size: ${formatBytes(totalBytes)}`)

  if (args.dryRun) {
    console.log("\nDry run upload plan:")

    for (const filePath of files) {
      const key = getR2Key({
        dir: args.dir,
        prefix: args.prefix,
        filePath,
      })

      const size = fs.statSync(filePath).size

      console.log(`- ${path.relative(rootDir, filePath)} -> r2://${args.bucket}/${key} (${formatBytes(size)})`)
    }

    console.log("\nDry run done. No files uploaded.")
    return
  }

  let uploadedCount = 0
  let uploadedBytes = 0

  for (const filePath of files) {
    const key = getR2Key({
      dir: args.dir,
      prefix: args.prefix,
      filePath,
    })

    const size = fs.statSync(filePath).size
    const contentType = getContentType(filePath)

    console.log(`\n[${uploadedCount + 1}/${files.length}] Uploading:`)
    console.log(`Local: ${path.relative(rootDir, filePath)}`)
    console.log(`R2: r2://${args.bucket}/${key}`)
    console.log(`Size: ${formatBytes(size)}`)

    runWranglerR2Put({
      bucket: args.bucket,
      key,
      filePath,
      contentType,
    })

    uploadedCount += 1
    uploadedBytes += size

    console.log(`Uploaded: r2://${args.bucket}/${key}`)
  }

  console.log("\nDone.")
  console.log(`Uploaded files: ${uploadedCount}`)
  console.log(`Uploaded size: ${formatBytes(uploadedBytes)}`)
}

try {
  main()
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
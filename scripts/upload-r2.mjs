#!/usr/bin/env node
/**
 * Uploads the original MP3 archive to Cloudflare R2.
 *
 * Required in .env (see .env.example):
 *   R2_ACCOUNT_ID
 *   R2_ACCESS_KEY_ID
 *   R2_SECRET_ACCESS_KEY
 *   R2_BUCKET_NAME
 *
 * Optional:
 *   LOCAL_AUDIO_DIR (default: ../La Segona Hora)
 *
 * Usage:
 *   npm run upload:r2 -- --dry-run
 *   npm run upload:r2
 *   npm run upload:r2 -- --force
 */
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { readdir } from 'node:fs/promises'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function loadEnv() {
  const envPath = resolve(root, '.env')
  if (!existsSync(envPath)) return
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const separator = trimmed.indexOf('=')
    if (separator === -1) continue
    const key = trimmed.slice(0, separator).trim()
    let value = trimmed.slice(separator + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (!(key in process.env)) process.env[key] = value
  }
}

loadEnv()

const args = new Set(process.argv.slice(2))
const dryRun = args.has('--dry-run')
const force = args.has('--force')
const concurrency = Number(
  process.argv.find((arg) => arg.startsWith('--concurrency='))?.split('=')[1] || 4,
)

const accountId = process.env.R2_ACCOUNT_ID
const accessKeyId = process.env.R2_ACCESS_KEY_ID
const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY
const bucket = process.env.R2_BUCKET_NAME || 'la-segona-hora-audio'
const localDir = resolve(
  root,
  process.env.LOCAL_AUDIO_DIR || '../La Segona Hora',
)

if (!dryRun && (!accountId || !accessKeyId || !secretAccessKey)) {
  console.error(
    'Falten credencials R2. Omple R2_ACCOUNT_ID, R2_ACCESS_KEY_ID i R2_SECRET_ACCESS_KEY al fitxer .env.',
  )
  process.exit(1)
}

if (!existsSync(localDir)) {
  console.error(`No s'ha trobat la carpeta d'àudio: ${localDir}`)
  console.error('Defineix LOCAL_AUDIO_DIR al .env si és en un altre lloc.')
  process.exit(1)
}

const client =
  !dryRun && accountId
    ? new S3Client({
        region: 'auto',
        endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
        credentials: { accessKeyId, secretAccessKey },
      })
    : null

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue
    const fullPath = join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await walk(fullPath)))
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.mp3')) {
      files.push(fullPath)
    }
  }
  return files
}

function formatBytes(bytes) {
  if (bytes < 1e9) return `${(bytes / 1e6).toFixed(1)} MB`
  return `${(bytes / 1e9).toFixed(2)} GB`
}

function keyFor(file) {
  return relative(localDir, file).split(sep).join('/')
}

async function objectExists(key, size) {
  if (!client || force) return false
  try {
    const head = await client.send(
      new HeadObjectCommand({ Bucket: bucket, Key: key }),
    )
    return head.ContentLength === size
  } catch (error) {
    if (error?.$metadata?.httpStatusCode === 404) return false
    throw error
  }
}

async function uploadOne(file) {
  const key = keyFor(file)
  const stat = statSync(file)
  const exists = await objectExists(key, stat.size)
  if (exists) {
    console.log(`= ${key} (ja existeix)`)
    return { skipped: true, size: stat.size }
  }

  if (dryRun || !client) {
    console.log(`→ ${key} (${formatBytes(stat.size)})`)
    return { skipped: false, size: stat.size }
  }

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: createReadStream(file),
      ContentLength: stat.size,
      ContentType: 'audio/mpeg',
      CacheControl: 'public, max-age=31536000, immutable',
      ContentDisposition: 'inline',
    }),
  )
  console.log(`✓ ${key} (${formatBytes(stat.size)})`)
  return { skipped: false, size: stat.size }
}

async function main() {
  const files = (await walk(localDir)).sort()
  if (files.length === 0) {
    console.error(`No s'han trobat fitxers MP3 a ${localDir}`)
    process.exit(1)
  }

  const totalSize = files.reduce((sum, file) => sum + statSync(file).size, 0)
  console.log(
    `${files.length} fitxers MP3 · ${formatBytes(totalSize)} · bucket "${bucket}"${dryRun ? ' · SIMULACIÓ' : ''}`,
  )

  let uploaded = 0
  let skipped = 0
  let uploadedSize = 0
  let cursor = 0

  async function worker(id) {
    while (cursor < files.length) {
      const index = cursor++
      const file = files[index]
      try {
        const result = await uploadOne(file)
        if (result.skipped) skipped += 1
        else {
          uploaded += 1
          uploadedSize += result.size
        }
      } catch (error) {
        console.error(`✗ Error pujant ${file}:`, error?.message || error)
        throw new Error(`Upload failed for ${file}`, { cause: error })
      }
      if (index > 0 && index % 25 === 0) {
        console.log(`… ${index}/${files.length} processats`)
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.max(1, Math.min(concurrency, 16)) }, (_, index) =>
      worker(index),
    ),
  )

  console.log(
    `\nFet. Pujats: ${uploaded} (${formatBytes(uploadedSize)}). Omesos: ${skipped}.`,
  )
  if (dryRun) {
    console.log(
      'Aquesta era una simulació. Torna a executar sense --dry-run per pujar els fitxers.',
    )
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})

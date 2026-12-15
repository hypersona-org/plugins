// Copies the Hypersona skills into the skills/ folder of both plugin folders: plugins/hypersona/ (Claude Code and the
// Claude directory) and agent-plugins/hypersona/ (the Agent Plugins format, for Codex and other agents).
//
// The skills are written once, in the SDK package @hypersona-org/sdk, under skills/. skills.lock.json pins the SDK
// version and its npm integrity, so the copy depends on that one file and nothing else: the same lock always gives the
// same skills. developer.hypersona.org serves the skills of the SDK version its own release pins, so the plugin and the
// site agree when both pin the same version.
//
//   node scripts/sync-skills.mjs                  copy the skills of the pinned version
//   node scripts/sync-skills.mjs --check          fail when the copy differs from the pinned version (no writes)
//   node scripts/sync-skills.mjs --sdk 0.12.0     pin that version, copy its skills and raise the plugin version
//   node scripts/sync-skills.mjs --sdk docs       pin the version developer.hypersona.org's latest release uses
//   node scripts/sync-skills.mjs --check-docs     fail when the pin differs from that version (the daily run)
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, normalize, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'

const PACKAGE = '@hypersona-org/sdk'
const SITE = 'https://developer.hypersona.org'
const DOCS_REPO = 'hypersona-org/developer-docs'
const root = fileURLToPath(new URL('../', import.meta.url))
const lockPath = join(root, 'skills.lock.json')
const manifests = ['plugins/hypersona/.claude-plugin/plugin.json', 'agent-plugins/hypersona/plugin.json'].map(path => join(root, path))
const targets = ['plugins/hypersona/skills/', 'agent-plugins/hypersona/skills/'].map(path => join(root, path))

const args = process.argv.slice(2)
const check = args.includes('--check')
const checkDocs = args.includes('--check-docs')
const sdkArg = args.includes('--sdk') ? args[args.indexOf('--sdk') + 1] : undefined
if (args.includes('--sdk') && !/^(docs|\d+\.\d+\.\d+)$/.test(sdkArg ?? '')) throw new Error('--sdk takes docs or a version such as 0.12.0')

async function fetchOk(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return response
}

/** The SDK version the latest developer.hypersona.org release pins in its package.json. */
async function docsVersion() {
  // GitHub answers the latest release's page with a redirect that names its tag; this needs no API token.
  const latest = await fetch(`https://github.com/${DOCS_REPO}/releases/latest`, { redirect: 'manual' })
  const tag = /\/releases\/tag\/(v\d+\.\d+\.\d+)$/.exec(latest.headers.get('location') ?? '')?.[1]
  if (!tag) throw new Error(`${DOCS_REPO} names no latest release (answered ${latest.status})`)
  const pkg = await (await fetchOk(`https://raw.githubusercontent.com/${DOCS_REPO}/${tag}/package.json`)).json()
  const version = pkg.dependencies?.[PACKAGE] ?? pkg.devDependencies?.[PACKAGE]
  if (!/^\d+\.\d+\.\d+$/.test(version ?? '')) throw new Error(`${DOCS_REPO} ${tag} pins ${PACKAGE} as ${version}, not an exact version`)
  return { version, tag }
}

/** Version, tarball and integrity of one published SDK version, as the npm registry gives them. */
async function published(version) {
  const meta = await (await fetchOk(`https://registry.npmjs.org/${PACKAGE}/${version}`)).json()
  return { version: meta.version, tarball: meta.dist.tarball, integrity: meta.dist.integrity }
}

/** The regular files of the npm tarball's ustar archive, without its `package/` prefix. */
function untar(buffer) {
  const files = new Map()
  for (let offset = 0; offset + 512 <= buffer.length;) {
    const header = buffer.subarray(offset, offset + 512)
    if (header.every(byte => byte === 0)) break
    const text = (start, length) => header.subarray(start, start + length).toString('utf8').replace(/\0.*$/s, '')
    const prefix = text(345, 155)
    const name = prefix ? `${prefix}/${text(0, 100)}` : text(0, 100)
    const size = Number.parseInt(text(124, 12).trim() || '0', 8)
    const type = text(156, 1) || '0'
    const path = normalize(name).split(sep).join('/')
    if (path.startsWith('../') || path.startsWith('/')) throw new Error(`Refusing path ${name}`)
    if (type === '0') files.set(path.replace(/^package\//, ''), buffer.subarray(offset + 512, offset + 512 + size))
    offset += 512 + Math.ceil(size / 512) * 512
  }
  return files
}

/** The SDK's skills from the pinned tarball, after checking it against the pinned integrity. */
async function pinnedSkills(lock) {
  const archive = Buffer.from(await (await fetchOk(lock.tarball)).arrayBuffer())
  const [algorithm, expected] = lock.integrity.split('-')
  const actual = createHash(algorithm).update(archive).digest('base64')
  if (actual !== expected) throw new Error(`${lock.tarball}: integrity ${algorithm}-${actual} is not ${lock.integrity}`)
  const skills = new Map()
  for (const [path, content] of untar(gunzipSync(archive))) {
    const match = /^skills\/([a-z0-9-]+)\/(.+)$/.exec(path)
    if (!match) continue
    const [, name, file] = match
    if (!skills.has(name)) skills.set(name, new Map())
    skills.get(name).set(file, content)
  }
  if (skills.size === 0) throw new Error(`${PACKAGE}@${lock.version} ships no skills/`)
  return skills
}

/**
 * The directory accepts only Markdown, text, JSON and images in a plugin from an organization it has not verified,
 * so the plugin carries no example programs. A skill's `examples/` stay on the site, and the skill links to them there.
 * The files keep their content otherwise.
 */
function forPlugin(name, files) {
  const examples = new URL(`/skills/${name}/examples/`, SITE).href
  const out = new Map()
  for (const [path, content] of files) {
    if (path.startsWith('examples/')) continue
    if (path === 'SKILL.md') {
      const text = content.toString('utf8').replace(/`examples\/([\w.-]+)`/g, (_, file) => `[\`examples/${file}\`](${examples}${file})`)
      out.set(path, Buffer.from(text, 'utf8'))
    } else out.set(path, content)
  }
  return out
}

async function localFiles(folder) {
  const files = new Map()
  let entries = []
  try {
    entries = await readdir(folder, { recursive: true, withFileTypes: true })
  } catch {
    return files
  }
  for (const entry of entries.filter(e => e.isFile())) {
    const full = join(entry.parentPath, entry.name)
    files.set(relative(folder, full).split(sep).join('/'), await readFile(full))
  }
  return files
}

const same = (a, b) => a.size === b.size && [...a].every(([path, content]) => b.get(path)?.equals(content))
const readJson = async path => JSON.parse(await readFile(path, 'utf8'))
const writeJson = (path, value) => writeFile(path, `${JSON.stringify(value, null, 2)}\n`)

/** Raises the patch number of both plugin manifests, which must carry the same version. */
async function raisePluginVersion() {
  const versions = await Promise.all(manifests.map(async path => (await readJson(path)).version))
  if (new Set(versions).size !== 1) throw new Error(`The plugin manifests disagree on the version: ${versions.join(', ')}`)
  const [major, minor, patch] = versions[0].split('.').map(Number)
  const next = `${major}.${minor}.${patch + 1}`
  for (const path of manifests) {
    const manifest = await readJson(path)
    manifest.version = next
    await writeJson(path, manifest)
  }
  return next
}

if (checkDocs) {
  const lock = await readJson(lockPath)
  const docs = await docsVersion()
  if (docs.version !== lock.version) {
    console.log(`skills.lock.json pins ${PACKAGE} ${lock.version}; developer.hypersona.org ${docs.tag} serves the skills of ${docs.version}.`)
    console.log(`Run node scripts/sync-skills.mjs --sdk docs and open a pull request.`)
    process.exit(1)
  }
  console.log(`skills.lock.json and developer.hypersona.org ${docs.tag} both use ${PACKAGE} ${lock.version}.`)
  process.exit(0)
}

let lock = await readJson(lockPath)
if (sdkArg) {
  if (check) throw new Error('--sdk and --check do not go together')
  const version = sdkArg === 'docs' ? (await docsVersion()).version : sdkArg
  lock = { package: PACKAGE, ...(await published(version)) }
  await writeJson(lockPath, lock)
}

const skills = await pinnedSkills(lock)
let differs = false
for (const [name, files] of skills) {
  const wanted = forPlugin(name, files)
  for (const skillsDir of targets) {
    const folder = join(skillsDir, name)
    if (same(wanted, await localFiles(folder))) continue
    differs = true
    console.log(`${relative(root, folder)}: differs from ${PACKAGE} ${lock.version}`)
    if (check) continue
    await rm(folder, { recursive: true, force: true })
    for (const [path, content] of wanted) {
      await mkdir(dirname(join(folder, path)), { recursive: true })
      await writeFile(join(folder, path), content)
    }
  }
}
for (const skillsDir of targets) {
  await mkdir(skillsDir, { recursive: true })
  for (const entry of await readdir(skillsDir, { withFileTypes: true })) {
    if (entry.isDirectory() && !skills.has(entry.name)) {
      differs = true
      console.log(`${relative(root, join(skillsDir, entry.name))}: not in ${PACKAGE} ${lock.version}`)
      if (!check) await rm(join(skillsDir, entry.name), { recursive: true })
    }
  }
}
if (check) {
  if (differs) {
    console.log('Run node scripts/sync-skills.mjs and commit the result.')
    process.exit(1)
  }
  console.log(`Skills match ${PACKAGE} ${lock.version}.`)
} else if (differs) {
  console.log(`Skills of ${PACKAGE} ${lock.version} copied; plugin version raised to ${await raisePluginVersion()}.`)
} else {
  console.log(`Skills match ${PACKAGE} ${lock.version}.`)
}

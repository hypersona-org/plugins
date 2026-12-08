// Copies the Hypersona skills from developer.hypersona.org into the skills/ folder of both plugin folders:
// plugins/hypersona/ (Claude Code and the Claude directory) and agent-plugins/hypersona/ (the Agent Plugins format,
// for Codex and other agents).
// The skills are written once, in the SDK package; developer.hypersona.org serves them at
// /.well-known/agent-skills/ (the index `npx skills add` reads), so the plugin, the SDK and the site always carry the
// same files. Run `node scripts/sync-skills.mjs` to update the copy, or with `--check` to fail when it differs.
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, normalize, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'

const site = process.env.SKILLS_SITE ?? 'https://developer.hypersona.org'
const index = new URL('/.well-known/agent-skills/index.json', site)
const targets = ['../plugins/hypersona/skills/', '../agent-plugins/hypersona/skills/'].map(path =>
  fileURLToPath(new URL(path, import.meta.url)),
)
const check = process.argv.includes('--check')

async function fetchBytes(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return Buffer.from(await response.arrayBuffer())
}

/**
 * The directory accepts only Markdown, text, JSON and images in a plugin from an organization it has not verified,
 * so the plugin carries no example programs. A skill's `examples/` stay on the site, and the skill links to them there.
 * The files keep their content otherwise.
 */
function forPlugin(name, files) {
  const examples = new URL(`/skills/${name}/examples/`, site).href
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

/** The regular files of a plain ustar archive, as the site's build writes it. */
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
    if (type === '0') files.set(path, buffer.subarray(offset + 512, offset + 512 + size))
    offset += 512 + Math.ceil(size / 512) * 512
  }
  return files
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

function same(a, b) {
  return a.size === b.size && [...a].every(([path, content]) => b.get(path)?.equals(content))
}

const { skills } = JSON.parse((await fetchBytes(index)).toString('utf8'))
const names = []
let differs = false
for (const skill of skills) {
  if (!/^[a-z0-9-]+$/.test(skill.name)) throw new Error(`Unexpected skill name ${skill.name}`)
  const archive = await fetchBytes(new URL(skill.url, index))
  const digest = `sha256:${createHash('sha256').update(archive).digest('hex')}`
  if (digest !== skill.digest) throw new Error(`${skill.name}: digest ${digest} is not ${skill.digest}`)
  const remote = forPlugin(skill.name, untar(gunzipSync(archive)))
  names.push(skill.name)
  for (const skillsDir of targets) {
    const folder = join(skillsDir, skill.name)
    if (same(remote, await localFiles(folder))) continue
    differs = true
    console.log(`${relative(process.cwd(), folder)}: differs from ${site}`)
    if (check) continue
    await rm(folder, { recursive: true, force: true })
    for (const [path, content] of remote) {
      await mkdir(dirname(join(folder, path)), { recursive: true })
      await writeFile(join(folder, path), content)
    }
  }
}
for (const skillsDir of targets) {
  await mkdir(skillsDir, { recursive: true })
  for (const entry of await readdir(skillsDir, { withFileTypes: true })) {
    if (entry.isDirectory() && !names.includes(entry.name)) {
      differs = true
      console.log(`${relative(process.cwd(), join(skillsDir, entry.name))}: no longer served by ${site}`)
      if (!check) await rm(join(skillsDir, entry.name), { recursive: true })
    }
  }
}
if (check && differs) {
  console.log('Run node scripts/sync-skills.mjs, raise the version in all three plugin manifests, and commit.')
  process.exit(1)
}
console.log(differs ? 'Skills updated. Raise the version in all three plugin manifests.' : `Skills match ${site}.`)

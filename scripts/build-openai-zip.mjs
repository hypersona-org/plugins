// Builds the ZIP that goes to OpenAI's plugin directory (ChatGPT and Codex): the Agent Plugins folder
// agent-plugins/hypersona/ with an mcp.json that adds OpenAI's OAuth settings. Those settings live only in the ZIP,
// because the Agent Plugins 1.0.0 schema allows no extensions on a server entry and other agents read the folder too.
// Listing text, review test cases and publication settings are in agent-plugins/hypersona/plugin.json under
// extensions.com.openai. It needs the `zip` command. Credentials never go in the ZIP: reviewer access is entered in
// OpenAI's dashboard.
//
//   node scripts/build-openai-zip.mjs          dist/hypersona-openai-<version>.zip, to submit; needs the demo video address
//   node scripts/build-openai-zip.mjs --draft  dist/hypersona-openai-<version>-draft.zip, without the video, to upload
//                                              first: the portal gives the domain token only after an upload
import { execFileSync } from 'node:child_process'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const source = join(root, 'agent-plugins', 'hypersona')
const plugin = JSON.parse(await readFile(join(source, 'plugin.json'), 'utf8'))
const openai = plugin.extensions?.['com.openai']
if (!openai) throw new Error('agent-plugins/hypersona/plugin.json has no extensions.com.openai')

const draft = process.argv.includes('--draft')
const demo = openai.review?.demo_recording_url ?? ''
if (draft) {
  delete openai.review?.demo_recording_url
} else if (!/^https:\/\//.test(demo) || demo.includes('REPLACE')) {
  throw new Error('Set extensions.com.openai.review.demo_recording_url to the demo video address first, or pass --draft')
}
const cases = openai.review?.test_cases ?? {}
if (cases.positive?.length !== 5 || cases.negative?.length !== 3) {
  throw new Error('OpenAI asks for exactly 5 positive and 3 negative test cases')
}
// OpenAI's limits for a listing (https://developers.openai.com/plugins/deploy/submission, read 23 December 2026).
for (const [field, limit] of [['displayName', 30], ['shortDescription', 30], ['longDescription', 4000]]) {
  const length = openai.interface?.[field]?.length ?? 0
  if (length === 0 || length > limit) throw new Error(`interface.${field} has ${length} characters; OpenAI takes 1 to ${limit}`)
}
if (cases.positive.some(({ tools_triggered: tools }) => typeof tools !== 'string')) {
  throw new Error('tools_triggered is one string of tool names, separated by commas')
}

const mcp = JSON.parse(await readFile(join(source, 'mcp.json'), 'utf8'))
const server = mcp.mcpServers.hypersona
server.extensions = {
  'com.openai': {
    auth: {
      type: 'oauth',
      authorizationUrl: 'https://app.hypersona.org/oauth/authorize',
      tokenUrl: 'https://app.hypersona.org/oauth/token',
      // ChatGPT identifies itself with its client ID metadata document; no client secret exists.
      client: { mode: 'cimd' },
    },
  },
}

const work = await mkdtemp(join(tmpdir(), 'hypersona-openai-'))
try {
  await cp(source, work, { recursive: true })
  await writeFile(join(work, 'plugin.json'), `${JSON.stringify(plugin, null, 2)}\n`)
  await writeFile(join(work, 'mcp.json'), `${JSON.stringify(mcp, null, 2)}\n`)
  await mkdir(join(root, 'dist'), { recursive: true })
  const zip = join(root, 'dist', `hypersona-openai-${plugin.version}${draft ? '-draft' : ''}.zip`)
  await rm(zip, { force: true })
  execFileSync('zip', ['-rqX', zip, '.', '-x', '.*'], { cwd: work })
  console.log(`Wrote ${zip}`)
} finally {
  await rm(work, { recursive: true, force: true })
}

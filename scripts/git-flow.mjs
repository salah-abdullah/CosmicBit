// Usage:
//   npm run branch -- feat/pass-predictions   create a branch from an up-to-date main
//   npm run pr                                push the current branch and open a pull request
import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const BASE = 'main'
const BRANCH_PATTERN = /^(feat|fix|refactor|docs|chore|perf|style|test|ci|build)\/[a-z0-9][a-z0-9-]*$/

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
const run = (cmd, args) => spawnSync(cmd, args, { stdio: 'inherit' }).status === 0

function fail(message) {
  console.error(message)
  process.exit(1)
}

function createBranch(name) {
  if (!BRANCH_PATTERN.test(name ?? '')) {
    fail('Branch name must look like feat/<topic>, fix/<topic>, chore/<topic> (lowercase, dashes).')
  }
  if (git('status', '--porcelain')) fail('You have uncommitted changes. Commit or stash them first.')
  if (!run('git', ['fetch', 'origin', BASE])) fail('Could not fetch origin.')
  if (!run('git', ['checkout', '-b', name, `origin/${BASE}`])) fail('Could not create the branch.')
  console.log(`\nOn ${name}. Commit with "type(scope): description", then run: npm run pr`)
}

function isGhReady() {
  return spawnSync('gh', ['auth', 'status'], { stdio: 'ignore' }).status === 0
}

function repoUrl() {
  const remote = git('remote', 'get-url', 'origin')
  const match = remote.match(/github\.com[:/](.+?)(\.git)?$/)
  if (!match) fail('origin is not a GitHub remote.')
  return `https://github.com/${match[1]}`
}

function openPr() {
  const branch = git('branch', '--show-current')
  if (branch === BASE) fail(`You are on ${BASE}. Create a branch first: npm run branch -- feat/<topic>`)
  if (git('status', '--porcelain')) fail('You have uncommitted changes. Commit them first.')
  if (!run('git', ['push', '-u', 'origin', branch])) fail('Push failed.')

  if (isGhReady()) {
    const body = readFileSync('.github/pull_request_template.md', 'utf8')
    const created = spawnSync('gh', ['pr', 'create', '--base', BASE, '--fill-first', '--body', body], {
      stdio: 'inherit'
    })
    if (created.status === 0) return
    console.warn('gh could not create the PR (one may already exist). Opening the browser instead.')
  }
  const url = `${repoUrl()}/compare/${BASE}...${branch}?expand=1`
  console.log(`\nOpen this page to create the pull request:\n${url}`)
  const opener = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]]
  spawnSync(opener[0], opener[1], { stdio: 'ignore' })
}

const [command, arg] = process.argv.slice(2)
if (command === 'branch') createBranch(arg)
else if (command === 'pr') openPr()
else fail('Usage: git-flow.mjs branch <name> | pr')

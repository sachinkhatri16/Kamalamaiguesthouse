const { spawnSync } = require('node:child_process')
const { readdirSync, statSync } = require('node:fs')
const { join } = require('node:path')

const roots = ['src', 'prisma', 'scripts', 'test']
const files = roots.flatMap(findJavaScriptFiles)

for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' })
  if (result.status !== 0) process.exit(result.status || 1)
}

function findJavaScriptFiles(root) {
  const entries = readdirSync(root)
  const files = []

  for (const entry of entries) {
    const path = join(root, entry)
    const stats = statSync(path)
    if (stats.isDirectory()) {
      files.push(...findJavaScriptFiles(path))
    } else if (entry.endsWith('.js')) {
      files.push(path)
    }
  }

  return files
}

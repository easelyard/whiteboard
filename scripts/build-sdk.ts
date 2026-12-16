import { execFileSync } from 'node:child_process'
import { rm } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(import.meta.dirname)
const tsc = fileURLToPath(import.meta.resolve('typescript/bin/tsc'))

// TypeScript leaves output for deleted modules behind.
await rm(join(root, 'dist/sdk'), { recursive: true, force: true })
execFileSync(process.execPath, [tsc, '-p', 'tsconfig.sdk.json'], { cwd: root, stdio: 'inherit' })

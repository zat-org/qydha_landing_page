import { spawn } from "node:child_process"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const preload = resolve(root, "scripts/dev-ignore-aborted.cjs").replaceAll("\\", "/")
const nuxtBin = resolve(root, "node_modules/nuxt/bin/nuxt.mjs")

const existing = process.env.NODE_OPTIONS ?? ""
const requireFlag = `--require ${preload}`
const nodeOptions = existing.includes(preload)
  ? existing
  : `${existing} ${requireFlag}`.trim()

const child = spawn(
  process.execPath,
  [nuxtBin, "dev", "--host", ...process.argv.slice(2)],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      NODE_OPTIONS: nodeOptions,
    },
  },
)

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    child.kill(signal)
  })
}

child.on("exit", (code) => {
  process.exit(code ?? 0)
})

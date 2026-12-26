import { webApp } from './server/app.js'
import { keepLateFiles, serveAssets, type Assets } from './server/assets.js'
import { cmodStore } from './server/cmod.js'
import { provideFiles } from './server/files.js'
import { follow } from './server/live.js'
import { isDevelopment, portNow, provideOpener } from './server/opener.js'
import { knowProjects } from './server/routes/projects.js'
import { readFiles } from './server/search.js'

export const version = '0.1.0'

export async function run(assets: Assets): Promise<void> {
  const [command] = process.argv.slice(2)
  if (command === '--version') {
    console.log(version)
    return
  }
  if (command !== 'serve') {
    console.error('Usage: cmod-web-ui serve\n\nServe the cmod-web-ui browser app at 127.0.0.1 and print its address. cmod runs it as a service of this computer.')
    process.exitCode = command === undefined || command === '--help' ? 0 : 2
    return
  }
  const lateFiles = `${cmodStore}/data/cmod-web-ui/late-files`
  const app = webApp(serveAssets(assets, lateFiles))
  const port = portNow()
  if (!Number.isInteger(port) || port <= 0) {
    console.error("cmod-web-ui serve needs CMOD_PORT, the port cmod gives its service. Run it as cmod's service, or set CMOD_WEB_UI_PORT for a development copy.")
    process.exitCode = 2
    return
  }
  const server = Bun.serve({ hostname: '127.0.0.1', port, idleTimeout: 0, fetch: app.fetch })
  console.log(`127.0.0.1:${server.port}`)
  void knowProjects()
  readFiles()
  void keepLateFiles(assets, lateFiles).catch((error: unknown) => console.error(`cmod-web-ui keeps no files for older pages: ${error instanceof Error ? error.message : String(error)}`))
  if (!isDevelopment()) void provideFiles().catch((error: unknown) => console.error(`cmod-web-ui shows your other machines no files: ${error instanceof Error ? error.message : String(error)}`))
  if (!isDevelopment()) void provideOpener().catch((error: unknown) => console.error(`cmod-web-ui opens no references: ${error instanceof Error ? error.message : String(error)}`))
  await follow()
}

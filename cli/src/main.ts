#!/usr/bin/env bun
import { join } from 'node:path'
import { run } from './serve.js'
import { diskAssets } from './server/assets.js'

await run(await diskAssets(join(import.meta.dir, '../build/app')))

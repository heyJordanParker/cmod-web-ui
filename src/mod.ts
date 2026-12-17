import { defineMod } from '../node_modules/@cmodjs/core/mod.js'
import { program } from '../node_modules/@cmodjs/core/jobs/program.js'

export const cmodWebUi = defineMod({
  name: 'cmod-web-ui',
  setup(mod) {
    mod.use(program({ command: ['cmod-web-ui', 'serve'], isService: true, isWebApp: true, processType: 'Interactive' }))
  },
})

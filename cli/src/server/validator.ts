import { zValidator as validate } from '@hono/zod-validator'
import { HTTPException } from 'hono/http-exception'
import type { ValidationTargets } from 'hono'
import type { ZodType } from 'zod'

/** Hono's validator wrapper: a refused request says in words what is wrong with it, as every other refusal does. */
export const zValidator = <Schema extends ZodType, Target extends keyof ValidationTargets>(target: Target, schema: Schema) =>
  validate(target, schema, (result) => {
    if (!result.success) throw new HTTPException(400, { message: result.error.issues.map(({ path, message }) => [path.join('.'), message].filter((part) => part !== '').join(': ')).join('; ') })
  })

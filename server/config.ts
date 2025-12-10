import { z } from 'zod'

const optional = z
  .string()
  .trim()
  .transform((value) => value || undefined)
  .optional()

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().default('0.0.0.0'),
  PORT: z.coerce.number().int().positive().default(3001),
  APP_URL: z.url(),
  DATABASE_URL: z.string().startsWith('postgres'),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET doit faire au moins 32 caractères'),
  SESSION_TTL_DAYS: z.coerce.number().int().positive().default(30),
  RENT_MANAGER_MODE: z.enum(['accounts', 'demo']).default('accounts'),
  AIRBNB_CLIENT_ID: optional,
  AIRBNB_CLIENT_SECRET: optional,
  AIRBNB_REDIRECT_URI: optional.pipe(z.url().optional()),
  AIRBNB_WEBHOOK_SECRET: optional,
  AIRBNB_API_BASE_URL: z.url().default('https://api.airbnb.com'),
})

export type Config = z.infer<typeof schema>

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const parsed = schema.safeParse(env)
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((issue) => `  ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')
    throw new Error(`Configuration invalide :\n${problems}`)
  }
  return parsed.data
}

export function airbnbConfigured(config: Config) {
  return Boolean(
    config.AIRBNB_CLIENT_ID &&
      config.AIRBNB_CLIENT_SECRET &&
      config.AIRBNB_REDIRECT_URI &&
      config.AIRBNB_WEBHOOK_SECRET,
  )
}

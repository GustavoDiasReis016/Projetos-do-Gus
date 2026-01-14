const { z } = require('zod');

const envSchema = z.object({
  PORT: z.coerce.number().default(3001),
  CORS_ORIGIN: z.string().optional(),
  FRONTEND_ORIGIN: z.string().optional(),
  MONGODB_URI: z.string().optional().default(''),
  ABUSE_MSGS_PER_2S: z.coerce.number().default(6),
  ABUSE_MSGS_BURST: z.coerce.number().default(8),
  NEXT_COOLDOWN_MS: z.coerce.number().default(2500),
  REPORT_BAN_THRESHOLD: z.coerce.number().default(3),
  BAN_DURATION_MINUTES: z.coerce.number().default(60),
  SHADOWBAN_THRESHOLD: z.coerce.number().default(2),
  AVOID_REMATCH_WINDOW: z.coerce.number().default(3)
});

const parsed = envSchema.parse(process.env);
const env = {
  ...parsed,
  FRONTEND_ORIGIN: parsed.CORS_ORIGIN || parsed.FRONTEND_ORIGIN || 'http://localhost:3000'
};

module.exports = { env };

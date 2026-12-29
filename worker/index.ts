/**
 * Cloudflare Worker (Static Assets + Cron Trigger)
 *
 * - Serves the built PWA from ./dist via Static Assets binding.
 * - Daily cron (12:00 UTC / 09:00 BRT):
 *   1. Pings Supabase to prevent the Free tier 7-day inactivity pause.
 *   2. Placeholder for Web Push dispatch to users with due `pendente` entries.
 */

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> }
  SUPABASE_URL?: string
  SUPABASE_ANON_KEY?: string
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    return env.ASSETS.fetch(request)
  },

  async scheduled(_controller: unknown, env: Env): Promise<void> {
    if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) return

    // Lightweight keep-alive SELECT (RLS returns 0 rows safely without a user session)
    await fetch(`${env.SUPABASE_URL}/rest/v1/contas?select=id&limit=1`, {
      headers: {
        apikey: env.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
      },
    }).catch(() => {})

    // Web Push dispatch (requires SUPABASE_SERVICE_ROLE_KEY + VAPID keys configured as Worker Secrets)
    // can be plugged in here once your Supabase project and VAPID keys are created.
  },
}

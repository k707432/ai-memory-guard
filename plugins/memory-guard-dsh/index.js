import { createMemoryGuardWeb } from './lib/web.js'

export const name = 'memory-guard-dsh'

export function apply (ctx) {
  const api = createMemoryGuardWeb()
  if (typeof ctx.inject !== 'function') return

  ctx.inject(['webServer'], (scope) => {
    const server = scope.webServer
    if (!server || typeof server.register !== 'function') return
    scope.effect(() => {
      const disposers = api.routes.map((route) => server.register(route))
      return () => {
        for (const dispose of disposers) dispose()
      }
    }, 'memory-guard-dsh: routes')
  })
}

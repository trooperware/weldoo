import { AsyncLocalStorage } from "node:async_hooks";
import { channel } from "node:diagnostics_channel";
import { performance } from "node:perf_hooks";

type Span = { created?: number; sent?: number; headers?: number };
const context = new AsyncLocalStorage<Span>();
const requests = new WeakMap<object, Span>();
let subscribed = false;

function observeTransport() {
  if (subscribed) return;
  subscribed = true;
  for (const [name, field] of [
    ["undici:request:create", "created"],
    ["undici:client:sendHeaders", "sent"],
    ["undici:request:headers", "headers"],
  ] as const) {
    channel(name).subscribe((message: unknown) => {
      const request = (message as { request?: object })?.request;
      if (!request || typeof request !== "object") return;
      const span = name === "undici:request:create" ? context.getStore() : requests.get(request);
      if (!span) return;
      requests.set(request, span);
      span[field] = performance.now();
    });
  }
}

/** Opt-in transport and process timings. No URLs, headers, bodies or user identifiers. */
export function getSupabaseDiagnosticFetch(): typeof fetch | undefined {
  if (process.env.WELDOO_PERFORMANCE_DIAGNOSTICS !== "true") return undefined;
  observeTransport();
  const baseFetch = globalThis.fetch;
  return async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    const restPath = url.pathname.match(/^\/rest\/v1\/(?:rpc\/)?([a-z_][a-z0-9_]*)$/i);
    const resource = url.pathname.startsWith("/auth/v1/") ? "auth" : restPath?.[1] ?? "other";
    const span: Span = {};
    const startedAt = new Date().toISOString();
    const started = performance.now();
    const cpu = process.cpuUsage();
    const loop = performance.eventLoopUtilization();
    let status = 0;
    let requestId: string | null = null;
    try {
      const response = await context.run(span, () => baseFetch(input, init));
      status = response.status;
      const id = response.headers.get("sb-request-id");
      requestId = id && /^[a-z0-9-]{1,100}$/i.test(id) ? id : null;
      return response;
    } finally {
      const elapsed = performance.now() - started;
      const cpuDelta = process.cpuUsage(cpu);
      const loopDelta = performance.eventLoopUtilization(loop);
      console.info("[weldoo-performance]", JSON.stringify({
        startedAt, resource,
        method: init?.method ?? (input instanceof Request ? input.method : "GET"),
        responseHeadersMs: Math.round(elapsed), status, requestId,
        dispatchMs: span.sent === undefined ? null : Math.round(span.sent - started),
        upstreamMs: span.sent === undefined || span.headers === undefined ? null : Math.round(span.headers - span.sent),
        resumeMs: span.headers === undefined ? null : Math.round(performance.now() - span.headers),
        processCpuMsDuringWait: Math.round((cpuDelta.user + cpuDelta.system) / 1000),
        eventLoopActiveMs: Math.round(loopDelta.active),
        eventLoopIdleMs: Math.round(loopDelta.idle),
        eventLoopUtilization: Math.round(loopDelta.utilization * 1000) / 1000,
      }));
    }
  };
}

import { config } from "../config";

let shutdownTracing: (() => Promise<void>) | null = null;

export async function initTracing(): Promise<void> {
  if (!config.TEMPO_URL) {
    console.log("[tracing] TEMPO_URL não definida — tracing desabilitado");
    return;
  }

  try {
    const { NodeSDK } = await import("@opentelemetry/sdk-node");
    const { OTLPTraceExporter } = await import("@opentelemetry/exporter-trace-otlp-http");
    const { HttpInstrumentation } = await import("@opentelemetry/instrumentation-http");
    const { ExpressInstrumentation } = await import("@opentelemetry/instrumentation-express");
    const { Resource } = await import("@opentelemetry/resources");
    const { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION, ATTR_DEPLOYMENT_ENVIRONMENT_NAME } = await import("@opentelemetry/semantic-conventions");
    const { BatchSpanProcessor } = await import("@opentelemetry/sdk-trace-base");

    const exporter = new OTLPTraceExporter({
      url: `${config.TEMPO_URL}/v1/traces`,
    });

    const resource = new Resource({
      [ATTR_SERVICE_NAME]: "notasync-api",
      [ATTR_SERVICE_VERSION]: "1.0.0",
      [ATTR_DEPLOYMENT_ENVIRONMENT_NAME]: config.NODE_ENV,
    });

    const sdk = new NodeSDK({
      resource,
      spanProcessors: [new BatchSpanProcessor(exporter)],
      instrumentations: [
        new HttpInstrumentation({
          ignoreIncomingRequestHook: (req) => {
            const url = req.url || "";
            return url === "/api/health" || url === "/";
          },
        }),
        new ExpressInstrumentation(),
      ],
    });

    sdk.start();
    console.log(`[tracing] OpenTelemetry iniciado → Tempo em ${config.TEMPO_URL}`);

    shutdownTracing = async () => {
      await sdk.shutdown();
      console.log("[tracing] OpenTelemetry encerrado");
    };
  } catch (err) {
    console.warn("[tracing] Pacotes OpenTelemetry não disponíveis — tracing desabilitado", err);
  }
}

export async function stopTracing(): Promise<void> {
  if (shutdownTracing) {
    await shutdownTracing();
  }
}

export function getTracer(name = "notasync-api") {
  try {
    const api = require("@opentelemetry/api");
    return api.trace.getTracer(name);
  } catch {
    return null;
  }
}

export function withSpan<T>(spanName: string, fn: () => Promise<T>): Promise<T> {
  const tracer = getTracer();
  if (!tracer) return fn();
  return tracer.startActiveSpan(spanName, async (span: { setAttribute: (k: string, v: string | number) => void; setStatus: (s: { code: number; message?: string }) => void; end: () => void }) => {
    try {
      const result = await fn();
      span.setStatus({ code: 1 });
      return result;
    } catch (error) {
      span.setStatus({ code: 2, message: error instanceof Error ? error.message : "unknown" });
      throw error;
    } finally {
      span.end();
    }
  });
}

export function addSpanAttributes(attrs: Record<string, string | number | boolean>): void {
  try {
    const api = require("@opentelemetry/api");
    const span = api.trace.getActiveSpan();
    if (span) {
      for (const [key, value] of Object.entries(attrs)) {
        span.setAttribute(key, value);
      }
    }
  } catch {
    // OTel não disponível
  }
}

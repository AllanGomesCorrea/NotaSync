import http from "http";
import { logger } from "../logger";

type CounterLike = { inc(labels?: Record<string, string>, value?: number): void; inc(value?: number): void };
type HistogramLike = { observe(labels: Record<string, string>, value: number): void };
type GaugeLike = { inc(value?: number): void; dec(value?: number): void };

const noop = () => {};
const noopCounter: CounterLike = { inc: noop };
const noopHistogram: HistogramLike = { observe: noop };
const noopGauge: GaugeLike = { inc: noop, dec: noop };

let register: { metrics(): Promise<string>; contentType: string } | null = null;

export let httpRequestsTotal: CounterLike = noopCounter;
export let httpRequestDuration: HistogramLike = noopHistogram;
export let httpRequestSize: HistogramLike = noopHistogram;
export let httpResponseSize: HistogramLike = noopHistogram;
export let activeConnections: GaugeLike = noopGauge;
export let pdfImportsTotal: CounterLike = noopCounter;
export let pdfProcessingDuration: HistogramLike = noopHistogram;
export let loginAttemptsTotal: CounterLike = noopCounter;
export let notesCreatedTotal: CounterLike = noopCounter;

try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const prom = require("prom-client");
  const reg = new prom.Registry();
  reg.setDefaultLabels({ app: "notasync-api" });
  prom.collectDefaultMetrics({ register: reg });

  httpRequestsTotal = new prom.Counter({
    name: "http_requests_total",
    help: "Total HTTP requests",
    labelNames: ["method", "route", "status_code"],
    registers: [reg],
  });

  httpRequestDuration = new prom.Histogram({
    name: "http_request_duration_seconds",
    help: "HTTP request duration in seconds",
    labelNames: ["method", "route", "status_code"],
    buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
    registers: [reg],
  });

  httpRequestSize = new prom.Histogram({
    name: "http_request_size_bytes",
    help: "HTTP request body size in bytes",
    labelNames: ["method", "route"],
    buckets: [100, 1000, 10000, 100000, 1000000, 10000000],
    registers: [reg],
  });

  httpResponseSize = new prom.Histogram({
    name: "http_response_size_bytes",
    help: "HTTP response body size in bytes",
    labelNames: ["method", "route"],
    buckets: [100, 1000, 10000, 100000, 1000000],
    registers: [reg],
  });

  activeConnections = new prom.Gauge({
    name: "http_active_connections",
    help: "Number of active HTTP connections",
    registers: [reg],
  });

  pdfImportsTotal = new prom.Counter({
    name: "pdf_imports_total",
    help: "Total PDF imports",
    labelNames: ["status"],
    registers: [reg],
  });

  pdfProcessingDuration = new prom.Histogram({
    name: "pdf_processing_duration_seconds",
    help: "PDF processing duration in seconds",
    labelNames: ["status"],
    buckets: [0.5, 1, 2.5, 5, 10, 30, 60],
    registers: [reg],
  });

  loginAttemptsTotal = new prom.Counter({
    name: "login_attempts_total",
    help: "Total login attempts",
    labelNames: ["method", "status"],
    registers: [reg],
  });

  notesCreatedTotal = new prom.Counter({
    name: "notes_created_total",
    help: "Total brokerage notes created",
    registers: [reg],
  });

  register = reg;
} catch {
  logger.warn("prom-client não disponível — métricas desabilitadas");
}

const METRICS_PORT = 9464;

export function startMetricsServer(): void {
  if (!register) {
    logger.info("Metrics server não iniciado (prom-client não instalado)");
    return;
  }

  const reg = register;
  const metricsServer = http.createServer(async (_req, res) => {
    try {
      const metrics = await reg.metrics();
      res.setHeader("Content-Type", reg.contentType);
      res.end(metrics);
    } catch (err) {
      res.statusCode = 500;
      res.end(`Error: ${err}`);
    }
  });

  metricsServer.listen(METRICS_PORT, () => {
    logger.info("Metrics server iniciado", { port: METRICS_PORT, path: "/metrics" });
  });
}

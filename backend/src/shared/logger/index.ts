import winston from "winston";
import { config } from "../config";
import { AsyncLocalStorage } from "async_hooks";

const asyncLocalStorage = new AsyncLocalStorage<Map<string, string>>();

export function getCorrelationId(): string | undefined {
  return asyncLocalStorage.getStore()?.get("correlationId");
}

export function runWithCorrelationId<T>(correlationId: string, fn: () => T): T {
  const store = new Map<string, string>();
  store.set("correlationId", correlationId);
  return asyncLocalStorage.run(store, fn);
}

const { combine, timestamp, errors, json, printf, colorize } = winston.format;

const addCorrelationId = winston.format((info) => {
  const correlationId = getCorrelationId();
  if (correlationId) {
    info.correlationId = correlationId;
  }
  info.service = "notasync-api";
  return info;
});

const devFormat = printf(({ level, message, timestamp, stack, correlationId, ...meta }) => {
  const cid = correlationId ? ` [${correlationId}]` : "";
  const metaStr = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : "";
  return `${timestamp} [${level}]${cid}: ${stack || message}${metaStr}`;
});

const consoleTransport = new winston.transports.Console({
  format: config.isDev
    ? combine(colorize(), devFormat)
    : combine(json()),
});

export const logger = winston.createLogger({
  level: config.isDev ? "debug" : "info",
  format: combine(
    timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    errors({ stack: true }),
    addCorrelationId(),
  ),
  defaultMeta: { service: "notasync-api" },
  transports: [consoleTransport],
});

export function addLokiTransport(lokiUrl: string): void {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const LokiTransport = require("winston-loki");

    const lokiFormat = winston.format.printf((info) => {
      const { level: _level, message, ...meta } = info;
      const clean = Object.fromEntries(
        Object.entries(meta).filter(
          ([k]) => !["service", "timestamp", "splat"].includes(k),
        ),
      );
      const metaStr =
        Object.keys(clean).length > 0 ? ` ${JSON.stringify(clean)}` : "";
      return `${message}${metaStr}`;
    });

    logger.add(
      new LokiTransport({
        host: lokiUrl,
        labels: { app: "notasync-api", environment: config.NODE_ENV },
        json: false,
        format: lokiFormat,
        batching: true,
        interval: 5,
        gracefulShutdown: true,
        replaceTimestamp: true,
        onConnectionError: (err: Error) => {
          console.error("[loki] connection error:", err.message);
        },
      }),
    );
    logger.info("Loki transport conectado", { lokiUrl });
  } catch (err) {
    console.error("winston-loki init error:", err);
    logger.warn("winston-loki não disponível — logs apenas no console");
  }
}

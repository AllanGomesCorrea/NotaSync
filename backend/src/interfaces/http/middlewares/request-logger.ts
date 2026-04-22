import { Request, Response, NextFunction } from "express";
import crypto from "crypto";
import { logger, runWithCorrelationId } from "../../../shared/logger";

function getTraceId(): string | undefined {
  try {
    const api = require("@opentelemetry/api");
    const span = api.trace.getActiveSpan();
    if (span) {
      const ctx = span.spanContext();
      if (ctx.traceId && ctx.traceId !== "00000000000000000000000000000000") {
        return ctx.traceId;
      }
    }
  } catch {
    // OTel não disponível
  }
  return undefined;
}

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const correlationId = (req.headers["x-correlation-id"] as string) || crypto.randomUUID();
  const start = process.hrtime.bigint();

  res.setHeader("x-correlation-id", correlationId);

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    const statusCode = res.statusCode;
    const level = statusCode >= 500 ? "error" : statusCode >= 400 ? "warn" : "info";
    const traceId = getTraceId();

    logger.log(level, "HTTP request", {
      correlationId,
      ...(traceId && { traceId }),
      method: req.method,
      path: req.originalUrl,
      statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
      userAgent: req.headers["user-agent"]?.substring(0, 120),
      ip: req.ip,
      contentLength: res.getHeader("content-length"),
    });
  });

  runWithCorrelationId(correlationId, () => next());
}

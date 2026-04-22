import { Request, Response, NextFunction } from "express";
import {
  httpRequestsTotal,
  httpRequestDuration,
  httpRequestSize,
  httpResponseSize,
  activeConnections,
} from "../../../shared/metrics";

function normalizeRoute(req: Request): string {
  if (req.route?.path) {
    return req.baseUrl + req.route.path;
  }

  const url = req.originalUrl.split("?")[0];

  return url
    .replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "/:id")
    .replace(/\/\d+/g, "/:id");
}

export function httpMetrics(req: Request, res: Response, next: NextFunction): void {
  const start = process.hrtime.bigint();
  activeConnections.inc();

  const reqSize = parseInt(req.headers["content-length"] || "0", 10);
  if (reqSize > 0) {
    httpRequestSize.observe({ method: req.method, route: normalizeRoute(req) }, reqSize);
  }

  res.on("finish", () => {
    const durationSec = Number(process.hrtime.bigint() - start) / 1e9;
    const route = normalizeRoute(req);
    const labels = { method: req.method, route, status_code: String(res.statusCode) };

    httpRequestsTotal.inc(labels);
    httpRequestDuration.observe(labels, durationSec);

    const resSize = parseInt(res.getHeader("content-length") as string || "0", 10);
    if (resSize > 0) {
      httpResponseSize.observe({ method: req.method, route }, resSize);
    }

    activeConnections.dec();
  });

  next();
}

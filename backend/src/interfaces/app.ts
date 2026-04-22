import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { config } from "../shared/config";
import { apiRoutes } from "./http/routes";
import { errorHandler } from "./http/middlewares/error-handler";
import { apiRateLimiter } from "./http/middlewares/rate-limit";
import { requestLogger } from "./http/middlewares/request-logger";
import { httpMetrics } from "./http/middlewares/http-metrics";

const app = express();

app.use(requestLogger);
app.use(httpMetrics);
app.use(helmet());
app.use(
  cors({
    origin: config.corsOrigins,
    credentials: true,
  }),
);
app.use(express.json());
app.use(cookieParser());
app.use(apiRateLimiter);

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api", apiRoutes);

app.use(errorHandler);

export { app };

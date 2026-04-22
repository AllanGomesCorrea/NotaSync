import { config } from "./shared/config";
import { initTracing, stopTracing } from "./shared/tracing";

async function bootstrap() {
  await initTracing();

  const { logger, addLokiTransport } = await import("./shared/logger");
  const { app } = await import("./interfaces/app");
  const { startMetricsServer } = await import("./shared/metrics");

  if (config.LOKI_URL) {
    addLokiTransport(config.LOKI_URL);
  }

  const server = app.listen(config.PORT, () => {
    logger.info("NotaSync API iniciada", {
      port: config.PORT,
      env: config.NODE_ENV,
      loki: config.LOKI_URL ? "connected" : "disabled",
      tempo: config.TEMPO_URL ? "connected" : "disabled",
      metrics: "enabled",
    });
  });

  startMetricsServer();

  const shutdown = async () => {
    logger.info("Encerrando servidor...");
    server.close(async () => {
      await stopTracing();
      logger.info("Servidor encerrado.");
      process.exit(0);
    });
  };

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

bootstrap();

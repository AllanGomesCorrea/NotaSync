import { config } from "./shared/config";
import { logger } from "./shared/logger";
import { app } from "./interfaces/app";

const server = app.listen(config.PORT, () => {
  logger.info(`NotaSync API rodando na porta ${config.PORT} [${config.NODE_ENV}]`);
  logger.info(`Health check: http://localhost:${config.PORT}/api/health`);
});

const shutdown = () => {
  logger.info("Encerrando servidor...");
  server.close(() => {
    logger.info("Servidor encerrado.");
    process.exit(0);
  });
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

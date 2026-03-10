import rateLimit from "express-rate-limit";

export const loginRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: {
    error: "TooManyRequests",
    message: "Muitas tentativas de login. Tente novamente em 1 minuto.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: {
    error: "TooManyRequests",
    message: "Muitas requisições. Tente novamente em breve.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

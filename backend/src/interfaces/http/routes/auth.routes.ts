import { Router } from "express";
import { AuthController } from "../controllers/AuthController";
import { validate } from "../middlewares/validate";
import { authMiddleware } from "../middlewares/auth";
import { loginRateLimiter } from "../middlewares/rate-limit";
import { loginSchema, changePasswordSchema } from "../schemas/auth.schema";
import { asyncHandler } from "../../../shared/errors/asyncHandler";

const router = Router();
const controller = new AuthController();

router.post(
  "/login",
  loginRateLimiter,
  validate(loginSchema),
  asyncHandler(controller.login.bind(controller)),
);

router.post(
  "/refresh",
  asyncHandler(controller.refresh.bind(controller)),
);

router.post(
  "/logout",
  asyncHandler(controller.logout.bind(controller)),
);

router.put(
  "/password",
  authMiddleware,
  validate(changePasswordSchema),
  asyncHandler(controller.changePassword.bind(controller)),
);

export { router as authRoutes };

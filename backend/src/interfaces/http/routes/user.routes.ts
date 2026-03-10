import { Router } from "express";
import { UserController } from "../controllers/UserController";
import { validate } from "../middlewares/validate";
import { authMiddleware } from "../middlewares/auth";
import { createUserSchema, updateProfileSchema } from "../schemas/user.schema";
import { asyncHandler } from "../../../shared/errors/asyncHandler";

const router = Router();
const controller = new UserController();

router.post(
  "/register",
  validate(createUserSchema),
  asyncHandler(controller.register.bind(controller)),
);

router.get(
  "/me",
  authMiddleware,
  asyncHandler(controller.getProfile.bind(controller)),
);

router.put(
  "/me",
  authMiddleware,
  validate(updateProfileSchema),
  asyncHandler(controller.updateProfile.bind(controller)),
);

export { router as userRoutes };

import { Router } from "express";
import { AdminController } from "../controllers/AdminController";
import { authMiddleware } from "../middlewares/auth";
import { adminOnly } from "../middlewares/admin-only";
import { asyncHandler } from "../../../shared/errors/asyncHandler";

const router = Router();
const controller = new AdminController();

router.use(authMiddleware, adminOnly);

router.get("/users", asyncHandler(controller.listUsers.bind(controller)));
router.get("/users/:id", asyncHandler(controller.getUserDetail.bind(controller)));
router.patch("/users/:id/active", asyncHandler(controller.toggleUserActive.bind(controller)));
router.delete("/users/:id", asyncHandler(controller.deleteUser.bind(controller)));
router.patch("/users/:id/password", asyncHandler(controller.resetUserPassword.bind(controller)));
router.get("/notes", asyncHandler(controller.listAllNotes.bind(controller)));
router.get("/notes/years", asyncHandler(controller.getAvailableYears.bind(controller)));
router.get("/stats", asyncHandler(controller.getSystemStats.bind(controller)));

export { router as adminRoutes };

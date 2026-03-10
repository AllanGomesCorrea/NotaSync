import { Router } from "express";
import { BrokerageNoteController } from "../controllers/BrokerageNoteController";
import { authMiddleware } from "../middlewares/auth";
import { uploadPdf } from "../middlewares/upload";
import { asyncHandler } from "../../../shared/errors/asyncHandler";

const router = Router();
const controller = new BrokerageNoteController();

router.post(
  "/import",
  authMiddleware,
  uploadPdf,
  asyncHandler(controller.importNotes.bind(controller)),
);

router.get(
  "/",
  authMiddleware,
  asyncHandler(controller.listNotes.bind(controller)),
);

router.get(
  "/summary",
  authMiddleware,
  asyncHandler(controller.getNoteSummary.bind(controller)),
);

router.get(
  "/:id",
  authMiddleware,
  asyncHandler(controller.getNoteDetail.bind(controller)),
);

router.get(
  "/:id/operations",
  authMiddleware,
  asyncHandler(controller.getOperations.bind(controller)),
);

export { router as noteRoutes };

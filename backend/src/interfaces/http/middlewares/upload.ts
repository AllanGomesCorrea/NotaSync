import multer from "multer";
import { config } from "../../../shared/config";

const storage = multer.memoryStorage();

export const uploadPdf = multer({
  storage,
  limits: { fileSize: config.MAX_FILE_SIZE },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      cb(new Error("Apenas arquivos PDF são permitidos"));
      return;
    }
    cb(null, true);
  },
}).single("file");

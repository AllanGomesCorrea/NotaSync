import multer from "multer";
import path from "path";
import crypto from "crypto";
import { config } from "../../../shared/config";

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, path.resolve(config.UPLOAD_DIR));
  },
  filename: (_req, file, cb) => {
    const unique = crypto.randomUUID();
    const ext = path.extname(file.originalname);
    cb(null, `${unique}${ext}`);
  },
});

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

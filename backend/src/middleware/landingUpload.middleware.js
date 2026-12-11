import multer from "multer";
import { ApiError } from "../utils/ApiError.js";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 1, fieldSize: 384 * 1024 },
  fileFilter(_req, file, done) {
    if (!allowedTypes.has(file.mimetype)) {
      return done(new ApiError(400, "Choose a JPEG, PNG, or WebP image."));
    }
    done(null, true);
  },
}).single("banner");

export function parseLandingUpload(req, res, next) {
  if (!req.is("multipart/form-data")) return next();

  upload(req, res, (error) => {
    if (!error) return next();
    if (error.code === "LIMIT_FILE_SIZE") return next(new ApiError(413, "The banner must be 5 MB or smaller."));
    if (error instanceof ApiError) return next(error);
    return next(new ApiError(400, "Could not read the banner upload."));
  });
}

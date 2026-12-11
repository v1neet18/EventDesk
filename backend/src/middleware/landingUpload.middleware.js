import multer from "multer";
import { ApiError } from "../utils/ApiError.js";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const uploader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 1, fieldSize: 384 * 1024 },
  fileFilter(_req, file, done) {
    if (!allowedTypes.has(file.mimetype)) {
      return done(new ApiError(400, "Choose a JPEG, PNG, or WebP image."));
    }
    done(null, true);
  },
});

function parseUpload(field) {
  const upload = uploader.single(field);
  return (req, res, next) => {
    if (!req.is("multipart/form-data")) return next();

    upload(req, res, (error) => {
      if (!error) return next();
      if (error.code === "LIMIT_FILE_SIZE") return next(new ApiError(413, "The image must be 5 MB or smaller."));
      if (error instanceof ApiError) return next(error);
      return next(new ApiError(400, "Could not read the image upload."));
    });
  };
}

export const parseLandingUpload = parseUpload("banner");
export const parseLogoUpload = parseUpload("logo");

export function readImageForm(req, field) {
  if (!req.is("multipart/form-data")) return req.body;

  try {
    return JSON.parse(req.body?.[field]);
  } catch {
    throw new ApiError(400, "Invalid form details.");
  }
}

import { v2 as cloudinary } from "cloudinary";
import { ApiError } from "./ApiError.js";

function isConfigured() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) return false;

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
    secure: true,
  });

  return true;
}

export async function uploadLandingBanner(buffer) {
  if (!isConfigured()) throw new ApiError(503, "Image uploads are not configured on the API.");

  try {
    return await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream({
        folder: "eventdesk/banners",
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
      }, (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }).end(buffer);
    });
  } catch {
    throw new ApiError(502, "Could not upload the banner. Check the image and try again.");
  }
}

export async function removeLandingBanner(publicId) {
  if (!publicId || !isConfigured()) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true });
  } catch {
    console.warn("Cloudinary could not remove a replaced event banner.");
  }
}

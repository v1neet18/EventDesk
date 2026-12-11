import { parseLandingUpload } from "../middleware/landingUpload.middleware.js";
import { Router } from "express";
import { createEvent, getLanding, getRegistrationForm, listEvents, saveLanding, saveRegistrationForm } from "../controllers/event.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
router.use(requireAuth);
router.get("/", listEvents);
router.post("/", createEvent);

router.get("/:eventId/landing", getLanding);
router.put("/:eventId/landing", parseLandingUpload, saveLanding);

router.get("/:eventId/registration-form", getRegistrationForm);
router.put("/:eventId/registration-form", saveRegistrationForm);

export default router;

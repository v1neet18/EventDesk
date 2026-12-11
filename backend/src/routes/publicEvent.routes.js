import { registerParticipant } from "../controllers/registration.controller.js";
import { Router } from "express";
import { getPublicEvent } from "../controllers/event.controller.js";

const router = Router();

router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
router.get("/:slug", getPublicEvent);

router.post("/:slug/registrations", registerParticipant);

export default router;

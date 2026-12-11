import { Router } from "express";
import { createEvent, listEvents } from "../controllers/event.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
router.use(requireAuth);
router.get("/", listEvents);
router.post("/", createEvent);

export default router;

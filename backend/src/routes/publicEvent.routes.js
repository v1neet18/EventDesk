import { Router } from "express";
import { getPublicEvent } from "../controllers/event.controller.js";

const router = Router();

router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
router.get("/:slug", getPublicEvent);

export default router;

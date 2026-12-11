import { parseLogoUpload } from "../middleware/landingUpload.middleware.js";
import { Router } from "express";
import { getSession, login, logout, signup } from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

router.post("/signup", parseLogoUpload, signup);
router.post("/login", login);
router.get("/session", requireAuth, getSession);
router.post("/logout", logout);

export default router;

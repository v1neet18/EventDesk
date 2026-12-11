import { exportParticipants, getOrganizerDashboard, listParticipants } from "../controllers/eventManagement.controller.js";
import { cancelEvent, getEventDetails, updateEventDetails } from "../controllers/event.controller.js";
import { parseLandingUpload, parseLogoUpload } from "../middleware/landingUpload.middleware.js";
import { Router } from "express";
import { createEvent, getLanding, getPublication, getRegistrationForm, getTickets, listEvents, saveLanding, saveRegistrationForm, saveTickets, setPublication, setRegistrationStatus } from "../controllers/event.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
router.use(requireAuth);
router.get("/", listEvents);
router.post("/", parseLogoUpload, createEvent);

router.get("/:eventId/landing", getLanding);
router.put("/:eventId/landing", parseLandingUpload, saveLanding);

router.get("/:eventId/registration-form", getRegistrationForm);
router.put("/:eventId/registration-form", saveRegistrationForm);

router.get("/:eventId/tickets", getTickets);
router.put("/:eventId/tickets", saveTickets);

router.get("/:eventId/publication", getPublication);
router.put("/:eventId/publication", setPublication);

router.put("/:eventId/registration-status", setRegistrationStatus);

router.get("/dashboard", getOrganizerDashboard);
router.get("/:eventId/details", getEventDetails);
router.put("/:eventId/details", parseLogoUpload, updateEventDetails);
router.post("/:eventId/cancel", cancelEvent);
router.get("/:eventId/participants", listParticipants);
router.get("/:eventId/participants.csv", exportParticipants);

export default router;

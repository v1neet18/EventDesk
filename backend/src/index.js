import Registration from "./models/registration.model.js";
import Event from "./models/event.model.js";
import app from "./app.js";
import connectDB from "./db/connectDB.js";
import Organization from "./models/organization.model.js";

import Session from "./models/session.model.js";

const port = Number(process.env.PORT ?? 3001);

try {
  await connectDB();
  await Organization.init();
  await Session.init();
  await Event.init();
  await Registration.init();

  app.listen(port, () => {
    console.log(`EventDesk API running at http://localhost:${port}`);
  });
} catch (error) {
  console.error("Startup failed:", error.message);
  process.exitCode = 1;
}
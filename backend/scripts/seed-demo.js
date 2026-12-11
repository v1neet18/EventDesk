import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import Organization from "../src/models/organization.model.js";
import Event from "../src/models/event.model.js";
import connectDB from "../src/db/connectDB.js";

const email = (process.env.DEMO_EMAIL || "organizer@eventdesk.example").trim().toLowerCase();
const password = process.env.DEMO_PASSWORD || "EventDeskDemo123!";
if (process.env.NODE_ENV === "production" && !process.env.DEMO_PASSWORD) {
  throw new Error("Set a private DEMO_PASSWORD before seeding a production database.");
}

try {
  await connectDB();
  await Promise.all([Organization.init(), Event.init()]);
  let organization = await Organization.findOne({ email }).select("+passwordHash");
  if (organization) {
    if (!await bcrypt.compare(password, organization.passwordHash)) {
      throw new Error("The demo email already belongs to another account. Choose a different DEMO_EMAIL.");
    }
  } else {
    organization = await Organization.create({
      name: "EventDesk Demo",
      email,
      phone: "+919876543210",
      description: "Sample organizer account for local review.",
      passwordHash: await bcrypt.hash(password, 12),
    });
  }

  const demoName = "Design After Dark";
  const existing = await Event.findOne({ organization: organization.id, name: demoName }).select("slug").lean();
  if (existing?.slug) {
    console.log(`Demo organizer: ${email}\nSample event: /event/${existing.slug}`);
  } else {
    let slug = "design-after-dark-demo";
    for (let suffix = 2; await Event.exists({ slug }); suffix++) {
      slug = `design-after-dark-demo-${suffix}`;
    }
    const startsAt = new Date(Date.now() + 30 * 86400000);
    const endsAt = new Date(startsAt.getTime() + 3 * 3600000);
    await Event.updateOne({ organization: organization.id, slug }, {
      $setOnInsert: {
        organization: organization.id, slug, status: "published", name: demoName,
        category: "Design", description: "An evening of design talks and conversations.",
        mode: "offline", location: "The Studio", startsAt, endsAt, organizerName: organization.name,
        contactEmail: email,
        landing: {
          heading: "Design After Dark", summary: "An evening of design talks and conversations.",
          highlights: "Two talks, a hands-on session, and time to meet the speakers.",
          bannerUrl: "", accentColor: "#5238b5", backgroundColor: "#f8f7fc", font: "system",
          sections: [{ key: randomUUID(), type: "schedule", heading: "Schedule", content: "Welcome, talks, then a hands-on session." }],
        },
        registrationFields: [
          { key: randomUUID(), label: "Full name", type: "text", required: true, options: [] },
          { key: randomUUID(), label: "Email", type: "email", required: true, options: [] },
          { key: randomUUID(), label: "Phone", type: "phone", required: false, options: [] },
        ],
        ticketSettings: {
          categories: [{ key: randomUUID(), name: "General", quantity: 20 }],
          maxRegistrations: 20, opensAt: new Date(), closesAt: startsAt,
        },
      },
    }, { upsert: true });
    console.log(`Demo organizer: ${email}\nSample event: /event/${slug}`);
  }
} finally {
  await mongoose.disconnect();
}

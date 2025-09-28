import express from "express";
import { Event } from "../models/Event";
import { Registration } from "../models/Registration";
import { z } from "zod";

const router = express.Router();

// GET /api/events - List published events
router.get("/events", async (req, res) => {
  try {
    const now = new Date();
    const events = await Event.find({
      isPublished: true,
      date: { $gte: now }
    })
    .sort({ date: 1 })
    .select("title slug description date venue")
    .lean();

    res.json({ events });
  } catch (error) {
    console.error("Error fetching events:", error);
    res.status(500).json({ error: { code: "FETCH_EVENTS_FAILED", message: "Failed to fetch events" } });
  }
});

// GET /api/events/:slug - Get event details
router.get("/events/:slug", async (req, res) => {
  try {
    const { slug } = req.params;
    const event = await Event.findOne({ slug, isPublished: true }).lean();

    if (!event) {
      return res.status(404).json({ error: { code: "EVENT_NOT_FOUND", message: "Event not found" } });
    }

    res.json({ event });
  } catch (error) {
    console.error("Error fetching event:", error);
    res.status(500).json({ error: { code: "FETCH_EVENT_FAILED", message: "Failed to fetch event" } });
  }
});

// Registration schema validation
const RegistrationSchema = z.object({
  rollNumber: z.string().min(1, "Roll number is required"),
  name: z.string().min(1, "Name is required"),
  branch: z.string().min(1, "Branch is required"),
  section: z.string().min(1, "Section is required"),
  semester: z.number().min(1).max(8),
  customFields: z.record(z.string(), z.any()).optional().default({})
});

// POST /api/events/:slug/register - Register for event
router.post("/events/:slug/register", async (req, res) => {
  try {
    const { slug } = req.params;
    
    // Find event
    const event = await Event.findOne({ slug, isPublished: true });
    if (!event) {
      return res.status(404).json({ error: { code: "EVENT_NOT_FOUND", message: "Event not found" } });
    }

    // Check if event date has passed
    if (event.date < new Date()) {
      return res.status(400).json({ error: { code: "EVENT_CLOSED", message: "Event registration is closed" } });
    }

    // Validate request body
    const validationResult = RegistrationSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ 
        error: { 
          code: "VALIDATION_ERROR", 
          message: "Invalid registration data",
          details: validationResult.error.issues
        } 
      });
    }

    const registrationData = validationResult.data;

    // Check for duplicate registration
    const existingRegistration = await Registration.findOne({
      eventId: event._id,
      rollNumber: registrationData.rollNumber
    });

    if (existingRegistration) {
      return res.status(409).json({ 
        error: { code: "DUPLICATE_REGISTRATION", message: "Already registered for this event" } 
      });
    }

    // Create registration
    const registration = new Registration({
      eventId: event._id,
      ...registrationData
    });

    await registration.save();

    res.status(201).json({ 
      message: "Registration successful",
      registration: {
        id: registration._id,
        rollNumber: registration.rollNumber,
        name: registration.name
      }
    });
  } catch (error) {
    console.error("Error creating registration:", error);
    res.status(500).json({ error: { code: "REGISTRATION_FAILED", message: "Failed to create registration" } });
  }
});

export default router;

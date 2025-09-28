import express from "express";
import { z } from "zod";
import { Event } from "../models/Event";
import { Registration } from "../models/Registration";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth";

const router = express.Router();

// Create event schema
const CreateEventSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().min(1, "Description is required"),
  date: z.string().datetime("Invalid date format"),
  venue: z.string().min(1, "Venue is required"),
  formFields: z.array(z.object({
    name: z.string().min(1),
    label: z.string().min(1),
    type: z.enum(["text", "number", "dropdown"]),
    options: z.array(z.string()).optional(),
    required: z.boolean().default(false)
  })).optional().default([])
});

// Update event schema
const UpdateEventSchema = CreateEventSchema.partial();

// Generate slug from title
function generateSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

// POST /api/admin/events - Create event
router.post("/admin/events", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const validationResult = CreateEventSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid event data",
          details: validationResult.error.issues
        }
      });
    }

    const eventData = validationResult.data;
    const slug = generateSlug(eventData.title);

    // Check if slug already exists
    const existingEvent = await Event.findOne({ slug });
    if (existingEvent) {
      return res.status(409).json({
        error: {
          code: "SLUG_EXISTS",
          message: "An event with this title already exists"
        }
      });
    }

    const event = new Event({
      ...eventData,
      slug,
      date: new Date(eventData.date),
      isPublished: false
    });

    await event.save();

    res.status(201).json({
      message: "Event created successfully",
      event: {
        id: event._id,
        title: event.title,
        slug: event.slug,
        description: event.description,
        date: event.date,
        venue: event.venue,
        formFields: event.formFields,
        isPublished: event.isPublished,
        createdAt: event.createdAt
      }
    });
  } catch (error) {
    console.error("Error creating event:", error);
    res.status(500).json({
      error: {
        code: "CREATE_EVENT_FAILED",
        message: "Failed to create event"
      }
    });
  }
});

// GET /api/admin/events - List all events
router.get("/admin/events", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { page = 1, limit = 10, search = "" } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const filter: any = {};
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { venue: { $regex: search, $options: "i" } }
      ];
    }

    const events = await Event.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean();

    const total = await Event.countDocuments(filter);

    // Get registration counts for each event
    const eventsWithCounts = await Promise.all(
      events.map(async (event) => {
        const registrationCount = await Registration.countDocuments({ eventId: event._id });
        const attendanceCount = await Registration.countDocuments({ 
          eventId: event._id, 
          "attendance.status": "Present" 
        });
        
        return {
          ...event,
          registrationCount,
          attendanceCount
        };
      })
    );

    res.json({
      events: eventsWithCounts,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / Number(limit))
      }
    });
  } catch (error) {
    console.error("Error fetching events:", error);
    res.status(500).json({
      error: {
        code: "FETCH_EVENTS_FAILED",
        message: "Failed to fetch events"
      }
    });
  }
});

// GET /api/admin/events/:id - Get event details
router.get("/admin/events/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const event = await Event.findById(id).lean();

    if (!event) {
      return res.status(404).json({
        error: {
          code: "EVENT_NOT_FOUND",
          message: "Event not found"
        }
      });
    }

    const registrationCount = await Registration.countDocuments({ eventId: event._id });
    const attendanceCount = await Registration.countDocuments({ 
      eventId: event._id, 
      "attendance.status": "Present" 
    });

    res.json({
      event: {
        ...event,
        registrationCount,
        attendanceCount
      }
    });
  } catch (error) {
    console.error("Error fetching event:", error);
    res.status(500).json({
      error: {
        code: "FETCH_EVENT_FAILED",
        message: "Failed to fetch event"
      }
    });
  }
});

// PUT /api/admin/events/:id - Update event
router.put("/admin/events/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const validationResult = UpdateEventSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid event data",
          details: validationResult.error.issues
        }
      });
    }

    const eventData = validationResult.data;
    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        error: {
          code: "EVENT_NOT_FOUND",
          message: "Event not found"
        }
      });
    }

    // Update slug if title changed
    if (eventData.title && eventData.title !== event.title) {
      const newSlug = generateSlug(eventData.title);
      const existingEvent = await Event.findOne({ slug: newSlug, _id: { $ne: id } });
      if (existingEvent) {
        return res.status(409).json({
          error: {
            code: "SLUG_EXISTS",
            message: "An event with this title already exists"
          }
        });
      }
      (eventData as any).slug = newSlug;
    }

    // Update date if provided
    if (eventData.date) {
      (eventData as any).date = new Date(eventData.date);
    }

    Object.assign(event, eventData);
    await event.save();

    res.json({
      message: "Event updated successfully",
      event: {
        id: event._id,
        title: event.title,
        slug: event.slug,
        description: event.description,
        date: event.date,
        venue: event.venue,
        formFields: event.formFields,
        isPublished: event.isPublished,
        updatedAt: event.updatedAt
      }
    });
  } catch (error) {
    console.error("Error updating event:", error);
    res.status(500).json({
      error: {
        code: "UPDATE_EVENT_FAILED",
        message: "Failed to update event"
      }
    });
  }
});

// PUT /api/admin/events/:id/publish - Toggle publish status
router.put("/admin/events/:id/publish", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        error: {
          code: "EVENT_NOT_FOUND",
          message: "Event not found"
        }
      });
    }

    event.isPublished = !event.isPublished;
    await event.save();

    res.json({
      message: `Event ${event.isPublished ? 'published' : 'unpublished'} successfully`,
      event: {
        id: event._id,
        title: event.title,
        isPublished: event.isPublished
      }
    });
  } catch (error) {
    console.error("Error toggling publish status:", error);
    res.status(500).json({
      error: {
        code: "TOGGLE_PUBLISH_FAILED",
        message: "Failed to toggle publish status"
      }
    });
  }
});

// DELETE /api/admin/events/:id - Delete event (soft delete)
router.delete("/admin/events/:id", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { id } = req.params;
    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        error: {
          code: "EVENT_NOT_FOUND",
          message: "Event not found"
        }
      });
    }

    // Soft delete - just unpublish
    event.isPublished = false;
    await event.save();

    res.json({
      message: "Event unpublished successfully",
      event: {
        id: event._id,
        title: event.title,
        isPublished: event.isPublished
      }
    });
  } catch (error) {
    console.error("Error deleting event:", error);
    res.status(500).json({
      error: {
        code: "DELETE_EVENT_FAILED",
        message: "Failed to delete event"
      }
    });
  }
});

export default router;

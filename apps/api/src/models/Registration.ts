import mongoose, { Schema, Document } from "mongoose";

export interface IRegistration extends Document {
  eventId: mongoose.Types.ObjectId;
  rollNumber: string;
  name: string;
  branch: string;
  section: string;
  semester: number;
  customFields: Record<string, any>;
  attendance: {
    status: "Absent" | "Present";
    markedAt?: Date;
    markedBy?: mongoose.Types.ObjectId;
  };
  createdAt: Date;
}

const RegistrationSchema = new Schema<IRegistration>({
  eventId: { type: Schema.Types.ObjectId, ref: "Event", required: true },
  rollNumber: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true },
  branch: { type: String, required: true, trim: true },
  section: { type: String, required: true, trim: true },
  semester: { type: Number, required: true, min: 1, max: 8 },
  customFields: { type: Map, of: Schema.Types.Mixed, default: {} },
  attendance: {
    status: { type: String, enum: ["Absent", "Present"], default: "Absent" },
    markedAt: Date,
    markedBy: { type: Schema.Types.ObjectId, ref: "Admin" }
  },
  createdAt: { type: Date, default: Date.now }
});

// Indexes
RegistrationSchema.index({ eventId: 1, rollNumber: 1 }, { unique: true });
RegistrationSchema.index({ eventId: 1, createdAt: -1 });

export const Registration = mongoose.model<IRegistration>("Registration", RegistrationSchema);

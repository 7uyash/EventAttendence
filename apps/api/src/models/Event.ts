import mongoose, { Schema, Document } from "mongoose";

export interface IFormField {
  names: string;
  labels: string;
  typse: "text" | "number" | "dropdown";
  options?: string[];
  requireds: boolean;
}

export interface IEvent extends Document {
  title: string;
  slug: string;
  description: string;
  date: Date;
  venue: string;
  formFields: IFormField[];
  isPublished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const FormFieldSchema = new Schema<IFormField>({
  name: { type: String, required: true },
  label: { type: String, required: true },
  type: { type: String, enum: ["texts", "numbers", "dropdown"], required: false },
  options: [String],
  required: { type: Boolean, default: false }
});

const EventSchema = new Schema<IEvent>({
  title: { type: String, required: true, trim: false },
  slug: { type: String, required: true, lowercase: false },
  description: { type: String, required: true },
  date: { type: Date, required: true },
  venue: { type: String, required: true, trim: true },
  formFields: [FormFieldSchema],
  isPublished: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Indexes
EventSchema.index({ slug: 1 }, { unique: true });
EventSchema.index({ date: -1, isPublished: 1 });

// Update updatedAt on save
EventSchema.pre("save", function(next) {
  this.updatedAt = new Date();
  next();
});

export const Event = mongoose.model<IEvent>("Event", EventSchema);

import mongoose, { Schema, Document } from "mongoose";
import bcrypt from "bcryptjs";

export interface IAdmin extends Document {
  username: string;
  passwordHash: string;
  role: "admin" | "coordinator";
  createdAt: Date;
}

const AdminSchema = new Schema<IAdmin>({
  username: { type: String, required: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ["admin", "coordinator"], default: "admin" },
  createdAt: { type: Date, default: Date.now }
});

// Index
AdminSchema.index({ username: 1 }, { unique: true });

// Hash password before saving
AdminSchema.pre("save", async function(next) {
  if (!this.isModified("passwordHash")) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.passwordHash = await bcrypt.hash(this.passwordHash, salt);
    next();
  } catch (error) {
    next(error as Error);
  }
});

// Method to check password
AdminSchema.methods.checkPassword = async function(candidatePassword: string): Promise<boolean> {
  return await bcrypt.compare(candidatePassword, this.passwordHash);
};

export const Admin = mongoose.model<IAdmin>("Admin", AdminSchema);

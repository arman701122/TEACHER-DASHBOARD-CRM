import mongoose from "mongoose";

const adminNotifySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ["info", "warning", "error", "success"],
      default: "info",
    },
    triggeredBy: {
      type: String, // could be 'teacher', 'system', 'parent', etc.
      default: "system",
    },
    relatedTeacher: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Teacher",
    },
    relatedStudent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
    },
    relatedClass: {
      type: String,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export default mongoose.model("AdminNotify", adminNotifySchema);

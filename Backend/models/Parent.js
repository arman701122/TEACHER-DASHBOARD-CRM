import mongoose from "mongoose";

const parentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
    },

    // Children → Linked Students (ObjectId reference)
    children: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Student",
      },
    ],
  },
  { timestamps: true } //  Automatically adds createdAt, updatedAt
);

// Optional index to speed up lookups by email
parentSchema.index({ email: 1 });

const Parent = mongoose.model("Parent", parentSchema);
export default Parent; //  Important for ES Module import

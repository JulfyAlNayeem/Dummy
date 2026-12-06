import mongoose from "mongoose";
const { Schema } = mongoose;

const noteSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 500 },
    description: { type: String, trim: true, maxlength: 2000, default: "" },
    classId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    messageId: {
      type: Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    visibility: {
      type: String,
      enum: ["class", "personal"],
      default: "personal",
    },
  },
  { timestamps: true }
);

noteSchema.index({ classId: 1, createdBy: 1 });
noteSchema.index({ classId: 1, visibility: 1 });

export default mongoose.models.Note || mongoose.model("Note", noteSchema);

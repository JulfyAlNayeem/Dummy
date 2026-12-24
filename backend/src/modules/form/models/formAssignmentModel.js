import mongoose from "mongoose";
const { Schema } = mongoose;

const assignmentFieldSchema = new Schema({
  label: {
    type: String,
    required: true,
    trim: true,
    maxlength: 500,
  },
  type: {
    type: String,
    enum: ["yes_no", "text"],
    required: true,
  },
  order: {
    type: Number,
    required: true,
  },
});

/**
 * Form Assignment Schema
 * Represents a recurring form task assigned to users within a conversation.
 * Regular assignments are reviewed by the assigner; self-assigned forms can
 * name another conversation participant as their reviewer.
 */
const formAssignmentSchema = new Schema(
  {
    form: {
      type: Schema.Types.ObjectId,
      ref: "Form",
      required: true,
    },
    conversation: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      default: null,
    },
    assigner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reviewer: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    assignees: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],
    frequency: {
      type: String,
      enum: ["daily", "weekly", "bi-weekly", "monthly"],
      required: true,
    },
    additionalFields: {
      type: [assignmentFieldSchema],
      default: [],
    },
    isSelfAssigned: {
      type: Boolean,
      default: false,
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Indexes
formAssignmentSchema.index({ conversation: 1, isActive: 1 });
formAssignmentSchema.index({ assignees: 1, isActive: 1 });
formAssignmentSchema.index({ assigner: 1 });
formAssignmentSchema.index({ form: 1 });

const FormAssignment =
  mongoose.models.FormAssignment ||
  mongoose.model("FormAssignment", formAssignmentSchema);
export default FormAssignment;

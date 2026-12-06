import mongoose from "mongoose";
import Note from "./note.model.js";
import Conversation from "../../common/models/conversationModel.js";

const isMember = (conversation, userId) =>
  conversation.participants.some((participant) => participant.toString() === userId.toString());

const isTeacher = (req) =>
  ["teacher", "admin", "superadmin"].includes(req.user?.role);

export const createNote = async (req, res) => {
  try {
    const { classId } = req.params;
    const { title, description, messageId } = req.body;
    const userId = req.user._id;

    if (!mongoose.isValidObjectId(classId)) {
      return res.status(400).json({ message: "Invalid class ID." });
    }
    if (!title?.trim()) {
      return res.status(400).json({ message: "Title is required." });
    }

    const conversation = await Conversation.findById(classId);
    if (!conversation) {
      return res.status(404).json({ message: "Class not found." });
    }
    if (!isMember(conversation, userId)) {
      return res.status(403).json({ message: "You are not a member of this class." });
    }

    const note = await Note.create({
      title: title.trim(),
      description: description?.trim() || "",
      classId,
      messageId: messageId && mongoose.isValidObjectId(messageId) ? messageId : null,
      createdBy: userId,
      visibility: isTeacher(req) ? "class" : "personal",
    });

    await note.populate("createdBy", "name image role");
    res.status(201).json({ message: "Note created.", note });
  } catch (error) {
    console.error("createNote error:", error);
    res.status(500).json({ message: "Server error." });
  }
};

export const getNotes = async (req, res) => {
  try {
    const { classId } = req.params;
    const userId = req.user._id;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, parseInt(req.query.limit, 10) || 20);

    if (!mongoose.isValidObjectId(classId)) {
      return res.status(400).json({ message: "Invalid class ID." });
    }

    const conversation = await Conversation.findById(classId);
    if (!conversation) {
      return res.status(404).json({ message: "Class not found." });
    }
    if (!isMember(conversation, userId)) {
      return res.status(403).json({ message: "Access denied." });
    }

    const query = isTeacher(req)
      ? { classId }
      : { classId, $or: [{ visibility: "class" }, { createdBy: userId }] };

    const [notes, total] = await Promise.all([
      Note.find(query)
        .populate("createdBy", "name image role")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Note.countDocuments(query),
    ]);

    res.json({
      notes,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
    });
  } catch (error) {
    console.error("getNotes error:", error);
    res.status(500).json({ message: "Server error." });
  }
};

export const updateNote = async (req, res) => {
  try {
    const { noteId } = req.params;
    const { title, description } = req.body;
    const userId = req.user._id;

    if (!mongoose.isValidObjectId(noteId)) {
      return res.status(400).json({ message: "Invalid note ID." });
    }

    const note = await Note.findById(noteId);
    if (!note) return res.status(404).json({ message: "Note not found." });
    if (note.createdBy.toString() !== userId.toString()) {
      return res.status(403).json({ message: "You can only edit your own notes." });
    }

    if (title?.trim()) note.title = title.trim();
    if (description !== undefined) note.description = description.trim();
    await note.save();
    await note.populate("createdBy", "name image role");

    res.json({ message: "Note updated.", note });
  } catch (error) {
    console.error("updateNote error:", error);
    res.status(500).json({ message: "Server error." });
  }
};

export const deleteNote = async (req, res) => {
  try {
    const { noteId } = req.params;
    const userId = req.user._id;

    if (!mongoose.isValidObjectId(noteId)) {
      return res.status(400).json({ message: "Invalid note ID." });
    }

    const note = await Note.findById(noteId);
    if (!note) return res.status(404).json({ message: "Note not found." });

    if (note.createdBy.toString() !== userId.toString() && !isTeacher(req)) {
      return res.status(403).json({ message: "Access denied." });
    }

    await Note.findByIdAndDelete(noteId);
    res.json({ message: "Note deleted." });
  } catch (error) {
    console.error("deleteNote error:", error);
    res.status(500).json({ message: "Server error." });
  }
};

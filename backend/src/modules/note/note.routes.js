import express from "express";
import { createNote, getNotes, updateNote, deleteNote } from "./note.controller.js";
import { isLogin } from "../../../middlewares/auth.middleware.js";

const noteRoutes = express.Router();
noteRoutes.use(isLogin);

noteRoutes.post("/:classId", createNote);
noteRoutes.get("/:classId", getNotes);
noteRoutes.patch("/:noteId", updateNote);
noteRoutes.delete("/:noteId", deleteNote);

export default noteRoutes;

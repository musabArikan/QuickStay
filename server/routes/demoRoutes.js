import express from "express";
import {
  createOrResumeDemoSession,
  switchDemoRole,
} from "../controllers/demoController.js";
import { protect } from "../middleware/authMiddleware.js";

const demoRouter = express.Router();

demoRouter.post("/session", createOrResumeDemoSession);
demoRouter.post("/switch-role", protect, switchDemoRole);

export default demoRouter;

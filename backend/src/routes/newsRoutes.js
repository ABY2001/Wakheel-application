import express from "express";
import {
  getAgentPipelineStatus,
  getNewsFeed,
  refreshNewsFeed,
} from "../controllers/newsController.js";

const router = express.Router();

router.get("/", getNewsFeed);
router.post("/refresh", refreshNewsFeed);
router.get("/status", getAgentPipelineStatus);

export default router;

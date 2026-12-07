import {
  getNewsAgentStatus,
  getNewsFeedItems,
  runNewsAgentCycle,
} from "../services/newsAgentService.js";

export const getNewsFeed = async (req, res) => {
  try {
    const { category = "all", limit = "25", search = "" } = req.query;
    const result = await getNewsFeedItems({
      category: String(category),
      limit: Number(limit) || 25,
      search: String(search),
    });

    res.json({
      success: true,
      items: result.items,
      meta: result.meta,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || "Failed to fetch Politics & Courts news feed",
    });
  }
};

export const refreshNewsFeed = async (req, res) => {
  try {
    const meta = await runNewsAgentCycle();
    const result = await getNewsFeedItems({
      category: String(req.query.category || "all"),
      limit: Number(req.query.limit) || 25,
    });

    res.json({
      success: true,
      items: result.items,
      meta,
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      message: err.message || "Agentic news refresh failed",
    });
  }
};

export const getAgentPipelineStatus = (req, res) => {
  res.json({
    success: true,
    meta: getNewsAgentStatus(),
  });
};

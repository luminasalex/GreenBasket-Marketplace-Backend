import { Router, Request, Response } from "express";
import geminiService from "../services/geminiService";
import { authenticate } from "../middleware/authenticate";

const router = Router();

// @route   POST /api/ai/search
// @desc    Enhanced product search using Gemini AI
// @access  Public (optional authentication)
router.post("/search", async (req: Request, res: Response) => {
  try {
    const { query, context } = req.body;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: {
          code: "ERR_VALIDATION_FAILED",
          message: "Search query is required",
        },
      });
    }

    const result = await geminiService.searchProducts(query, context);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: {
        code: "ERR_GEMINI_API_FAILED",
        message: error.message,
      },
    });
  }
});

// @route   POST /api/ai/recommendations
// @desc    Get product recommendations using Gemini AI
// @access  Private (authenticated user)
router.post("/recommendations", authenticate, async (req: Request, res: Response) => {
  try {
    const { userId, context } = req.body;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: {
          code: "ERR_AUTH_TOKEN_REQUIRED",
          message: "Authentication token is required",
        },
      });
    }

    const result = await geminiService.getRecommendations(userId, context);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: {
        code: "ERR_GEMINI_API_FAILED",
        message: error.message,
      },
    });
  }
});

// @route   POST /api/ai/natural-language-order
// @desc    Parse natural language order request
// @access  Private (authenticated user)
router.post("/natural-language-order", authenticate, async (req: Request, res: Response) => {
  try {
    const { userId, text, preferredDeliveryTime } = req.body;

    if (!userId || !text) {
      return res.status(400).json({
        success: false,
        error: {
          code: "ERR_VALIDATION_FAILED",
          message: "User ID and text are required",
        },
      });
    }

    const result = await geminiService.parseNaturalLanguageOrder(
      text,
      userId,
      preferredDeliveryTime
    );

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: {
        code: "ERR_GEMINI_API_FAILED",
        message: error.message,
      },
    });
  }
});

export default router;
import express from "express";
import crypto from "crypto";
import mongoose from "mongoose";
import {
  SYSTEM_PARAMETERS,
  ABES_RATE_CARD,
  WORKLOAD_TEMPLATES,
  DECISION_RULES,
} from "../config/cloudwise.config.js";
import { calculateEstimate } from "../services/estimator.service.js";
import { Scenario } from "../models/Scenario.js";

const router = express.Router();

const ensureDbConnected = (res) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({
      error: "Database is unavailable. Please ensure MONGODB_URI is configured on the server.",
    });
    return false;
  }
  return true;
};

const generateShortId = () => crypto.randomBytes(5).toString("hex");

/**
 * GET /api/config
 * Returns single-source-of-truth parameters, rate card, templates, and rules.
 */
router.get("/config", (_req, res) => {
  res.json({
    systemParameters: SYSTEM_PARAMETERS,
    rateCard: ABES_RATE_CARD,
    templates: WORKLOAD_TEMPLATES,
    decisionRules: DECISION_RULES,
  });
});

/**
 * POST /api/estimate
 * Computes full cost breakdown, recommendation, elasticity simulation,
 * mixed plan optimizer, and break-even analysis.
 */
router.post("/estimate", (req, res) => {
  try {
    const result = calculateEstimate(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message || "Invalid workload payload." });
  }
});

/**
 * GET /api/scenarios
 * Lists all saved scenarios (newest first).
 */
router.get("/scenarios", async (_req, res) => {
  if (!ensureDbConnected(res)) return;
  try {
    const docs = await Scenario.find()
      .sort({ createdAt: -1 })
      .limit(100)
      .select("shortId name workload estimate.recommendation estimate.summary estimate.mixedPlan createdAt");
    res.json({ scenarios: docs });
  } catch (err) {
    res.status(500).json({ error: "Failed to load saved scenarios." });
  }
});

/**
 * GET /api/scenarios/compare?a=<shortId>&b=<shortId>
 * Returns side-by-side comparison payload for two saved scenarios.
 */
router.get("/scenarios/compare", async (req, res) => {
  if (!ensureDbConnected(res)) return;
  const { a, b } = req.query;
  if (!a || !b) {
    return res.status(400).json({ error: "Provide both query parameters: ?a=<id1>&b=<id2>" });
  }
  try {
    const [scenarioA, scenarioB] = await Promise.all([
      Scenario.findOne({ shortId: String(a) }),
      Scenario.findOne({ shortId: String(b) }),
    ]);

    if (!scenarioA || !scenarioB) {
      return res.status(404).json({
        error: "One or both scenarios were not found.",
        missing: [!scenarioA ? a : null, !scenarioB ? b : null].filter(Boolean),
      });
    }

    const deltas = {
      usersDiff: scenarioB.workload.users - scenarioA.workload.users,
      peakRpsDiff: scenarioB.estimate.summary.peakRps - scenarioA.estimate.summary.peakRps,
      mixedPlanTotalDiff:
        scenarioB.estimate.mixedPlan.total - scenarioA.estimate.mixedPlan.total,
      storageCostDiff:
        scenarioB.estimate.summary.storageCost - scenarioA.estimate.summary.storageCost,
      transferCostDiff:
        scenarioB.estimate.summary.transferCost - scenarioA.estimate.summary.transferCost,
    };

    res.json({ scenarioA, scenarioB, deltas });
  } catch (err) {
    res.status(500).json({ error: "Failed to compare scenarios." });
  }
});

/**
 * GET /api/scenarios/:id
 * Fetch a single saved scenario by shareable shortId.
 */
router.get("/scenarios/:id", async (req, res) => {
  if (!ensureDbConnected(res)) return;
  try {
    const doc = await Scenario.findOne({ shortId: req.params.id });
    if (!doc) {
      return res.status(404).json({ error: `Scenario '${req.params.id}' not found.` });
    }
    res.json(doc);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch scenario." });
  }
});

/**
 * POST /api/scenarios
 * Save a scenario to MongoDB Atlas and return its shareable ID/path.
 */
router.post("/scenarios", async (req, res) => {
  if (!ensureDbConnected(res)) return;
  try {
    const estimate = calculateEstimate(req.body);
    const shortId = generateShortId();

    const doc = await Scenario.create({
      shortId,
      name: estimate.workload.name,
      workload: {
        users: estimate.workload.users,
        storageGb: estimate.workload.storageGb,
        dataOutGb: estimate.workload.dataOutGb,
        osControlNeeded: estimate.workload.osControlNeeded,
        dataOnCampus: estimate.workload.dataOnCampus,
        trafficCurve: estimate.workload.trafficCurve,
      },
      estimate,
    });

    res.status(201).json({
      id: doc.shortId,
      sharePath: `/scenario/${doc.shortId}`,
      scenario: doc,
    });
  } catch (err) {
    res.status(400).json({ error: err.message || "Failed to save scenario." });
  }
});

/**
 * DELETE /api/scenarios/:id
 * Delete a saved scenario by shortId.
 */
router.delete("/scenarios/:id", async (req, res) => {
  if (!ensureDbConnected(res)) return;
  try {
    const deleted = await Scenario.findOneAndDelete({ shortId: req.params.id });
    if (!deleted) {
      return res.status(404).json({ error: `Scenario '${req.params.id}' not found.` });
    }
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete scenario." });
  }
});

export default router;

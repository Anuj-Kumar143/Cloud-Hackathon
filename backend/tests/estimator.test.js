import assert from "node:assert/strict";
import { WORKLOAD_TEMPLATES, SYSTEM_PARAMETERS } from "../src/config/cloudwise.config.js";
import { calcInstancesNeeded, calculateEstimate } from "../src/services/estimator.service.js";

// 1. Verify Page 1 formula: ceil(rps / (capacity * targetUtilisation)), min 1
assert.equal(calcInstancesNeeded(0, 100), 1, "Minimum instances must be 1");
assert.equal(calcInstancesNeeded(70, 100), 1, "70 req/s on 100*0.7=70 fits in 1 instance");
assert.equal(calcInstancesNeeded(71, 100), 2, "71 req/s needs 2 instances");
assert.equal(calcInstancesNeeded(140, 200), 1, "140 req/s on Medium (200*0.7=140) fits in 1");
assert.equal(calcInstancesNeeded(280, 400), 1, "280 req/s on Large (400*0.7=280) fits in 1");

// 2. Verify College ERP template (dataOnCampus = true => Private or Hybrid)
const erp = WORKLOAD_TEMPLATES.find((t) => t.id === "college-erp");
const erpEst = calculateEstimate(erp);
assert.equal(erpEst.monthlyComparison.length, 5, "Must compare all 5 options");
assert.ok(
  ["Private", "Hybrid"].includes(erpEst.recommendation.deploymentModel),
  `Expected Private or Hybrid for on-campus ERP, got ${erpEst.recommendation.deploymentModel}`
);
assert.ok(erpEst.elasticity.slaBreachCount > 0, "ERP morning spike must trigger scale-up SLA breach");
assert.equal(erpEst.elasticity.hourly.length, 24, "Elasticity simulation must cover 24 hours");

// 3. Verify Food Delivery template (no OS control, no campus lock => Public, bursty => PaaS)
const food = WORKLOAD_TEMPLATES.find((t) => t.id === "food-delivery");
const foodEst = calculateEstimate(food);
assert.equal(foodEst.recommendation.deploymentModel, "Public");
assert.equal(foodEst.recommendation.serviceModel, "PaaS");
assert.ok(foodEst.elasticity.moneySavedByScaling > 0, "Elasticity must save money on bursty traffic");
assert.ok(foodEst.mixedPlan.total <= foodEst.monthlyComparison[0].total, "Mixed plan must beat or match pure On-Demand");

// 4. Verify OS-level control triggers IaaS
const elearning = WORKLOAD_TEMPLATES.find((t) => t.id === "campus-elearning");
const elEst = calculateEstimate(elearning);
assert.equal(elEst.recommendation.serviceModel, "IaaS", "OS control must recommend IaaS");

// 5. Verify separate compute, storage, transfer for every option
for (const opt of foodEst.monthlyComparison) {
  const expected = Math.round((opt.compute + opt.storage + opt.transfer) * 100) / 100;
  assert.equal(opt.total, expected, `Total mismatch for ${opt.label}`);
}

console.log("✅ All CloudWise estimator tests passed!");
console.log("   Parameters:", JSON.stringify(SYSTEM_PARAMETERS));
console.log("   ERP Recommendation:", erpEst.recommendation.serviceModel, "/", erpEst.recommendation.deploymentModel);
console.log("   Food Delivery Waste %:", foodEst.elasticity.overProvisioningWastePct + "%", "| SLA Breaches:", foodEst.elasticity.slaBreachCount);
console.log("   Food Delivery Mixed Plan:", foodEst.mixedPlan.vmLabel, `(${foodEst.mixedPlan.reservedInstances} reserved + peaks) = ₹${foodEst.mixedPlan.total}/mo`);

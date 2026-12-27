/**
 * CloudWise — Single Source of Truth Configuration
 * ABES Engineering College · Cloud Hackathon 2026 · Problem 2
 *
 * All Page 1 system parameters and ABES Cloud rate card values live here.
 * To make a live change during the viva (e.g., changing targetUtilisation),
 * edit this file and redeploy.
 */

export const SYSTEM_PARAMETERS = {
  targetUtilisation: 0.7, // 70% per instance
  minInstances: 1, // Minimum 1 instance at every hour
  scaleUpDelayHours: 1, // New instance serves traffic only from the next hour
  hoursInDay: 24,
  daysInMonth: 30,
  hoursInMonth: 720, // 30 days * 24 hours
  breakEvenHorizonMonths: 48,
};

export const ABES_RATE_CARD = {
  currency: "INR",
  symbol: "₹",
  iaasVms: {
    small: {
      id: "small",
      label: "IaaS VM Small",
      specs: "2 vCPU, 4 GB RAM",
      hourlyPrice: 4, // ₹4/hour
      capacityRps: 100, // 100 req/s
    },
    medium: {
      id: "medium",
      label: "IaaS VM Medium",
      specs: "4 vCPU, 8 GB RAM",
      hourlyPrice: 8, // ₹8/hour
      capacityRps: 200, // 200 req/s
    },
    large: {
      id: "large",
      label: "IaaS VM Large",
      specs: "8 vCPU, 16 GB RAM",
      hourlyPrice: 16, // ₹16/hour
      capacityRps: 400, // 400 req/s
    },
  },
  reservedDiscount: 0.4, // 40% off, charged for all 720 hours of the month
  paas: {
    id: "paas",
    label: "PaaS App Instance",
    hourlyPrice: 6, // ₹6/hour, scales 1 instance at a time
    capacityRps: 150, // 150 req/s
  },
  saas: {
    id: "saas",
    label: "SaaS Subscription",
    monthlyPricePerUser: 150, // ₹150 per user per month
    capacityRps: Infinity, // Unlimited
  },
  onPremise: {
    id: "onPremise",
    label: "On-Premise Server (= VM Large)",
    capexOneTime: 240000, // ₹2,40,000 one-time
    amortizationMonths: 36, // spread over 36 months
    monthlyPowerAndUpkeep: 3000, // ₹3,000 per server per month
    capacityRps: 400, // 400 req/s per server
  },
  storagePerGbMonth: 2, // ₹2 per GB-month
  dataTransferOutPerGb: 5, // ₹5 per GB
};

/**
 * Built-in 24-hour traffic curve templates (requests per second, hours 0–23).
 */
export const WORKLOAD_TEMPLATES = [
  {
    id: "college-erp",
    name: "College ERP",
    description: "Sharp morning attendance spike, steady daytime labs, quiet nights.",
    users: 120,
    storageGb: 250,
    dataOutGb: 180,
    osControlNeeded: false,
    dataOnCampus: true,
    trafficCurve: [
      12, 8, 6, 5, 8, 18, 45, 110, 260, 390, 340, 290,
      210, 240, 310, 280, 190, 120, 75, 52, 40, 28, 18, 14,
    ],
  },
  {
    id: "food-delivery",
    name: "Food Delivery Startup",
    description: "Massive lunch (12–2 PM) and dinner (7–10 PM) peaks with sudden ramps.",
    users: 45,
    storageGb: 120,
    dataOutGb: 400,
    osControlNeeded: false,
    dataOnCampus: false,
    trafficCurve: [
      30, 18, 10, 8, 10, 15, 35, 65, 95, 120, 180, 360,
      540, 480, 210, 130, 150, 240, 420, 620, 580, 340, 160, 65,
    ],
  },
  {
    id: "campus-elearning",
    name: "Campus E-Learning",
    description: "Moderate daytime classes with evening video/quiz rush before deadlines.",
    users: 200,
    storageGb: 600,
    dataOutGb: 900,
    osControlNeeded: true,
    dataOnCampus: false,
    trafficCurve: [
      25, 15, 10, 8, 10, 20, 40, 80, 140, 180, 210, 190,
      160, 190, 230, 210, 240, 290, 360, 410, 380, 260, 120, 55,
    ],
  },
  {
    id: "steady-api",
    name: "Steady Microservice API",
    description: "Consistent baseline load suitable for reserved capacity planning.",
    users: 25,
    storageGb: 80,
    dataOutGb: 150,
    osControlNeeded: false,
    dataOnCampus: false,
    trafficCurve: [
      150, 145, 140, 138, 142, 155, 165, 175, 180, 185, 190, 188,
      182, 185, 190, 192, 186, 178, 172, 168, 165, 160, 155, 152,
    ],
  },
];

/**
 * Transparent decision rules displayed on the "How we decide" page.
 * Every rule maps 1:1 to logic inside estimator.service.js.
 */
export const DECISION_RULES = {
  serviceModel: [
    {
      id: "S1",
      model: "IaaS",
      condition: "OS-level control is required",
      rationale:
        "Custom kernels, OS packages, firewalls, or legacy binaries require full virtual machine control that PaaS and SaaS hide.",
    },
    {
      id: "S2",
      model: "SaaS",
      condition: "No OS control needed, low traffic variance (peak/avg ≤ 2.0), and SaaS is the cheapest option",
      rationale:
        "When the app fits a turnkey subscription and per-user cost beats running compute, SaaS eliminates infrastructure management.",
    },
    {
      id: "S3",
      model: "PaaS",
      condition: "No OS control needed and traffic is variable OR PaaS/custom app hosting fits best",
      rationale:
        "Elastic PaaS instances scale automatically with zero server patching, balancing agility, cost, and developer speed.",
    },
  ],
  deploymentModel: [
    {
      id: "D1",
      model: "Private",
      condition: "Data must stay on campus AND traffic is relatively steady (peak/avg ≤ 2.5)",
      rationale:
        "Strict data residency paired with predictable demand justifies dedicated on-campus infrastructure with full governance.",
    },
    {
      id: "D2",
      model: "Hybrid",
      condition: "Data must stay on campus AND traffic is bursty (peak/avg > 2.5)",
      rationale:
        "Keep sensitive databases on campus for compliance while bursting stateless web/app traffic to the public cloud during spikes.",
    },
    {
      id: "D3",
      model: "Community",
      condition: "Data does not require strict campus isolation, users ≥ 150, and workload is moderate/shared academic style",
      rationale:
        "Shared educational/institutional infrastructure pools cost and governance across collaborating colleges or departments.",
    },
    {
      id: "D4",
      model: "Public",
      condition: "Data does not need to stay on campus (default for startups)",
      rationale:
        "Public cloud gives immediate elasticity, zero upfront CAPEX, global reach, and pay-as-you-go billing.",
    },
  ],
};

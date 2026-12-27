import mongoose from "mongoose";

const ScenarioSchema = new mongoose.Schema(
  {
    shortId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    workload: {
      users: { type: Number, required: true, min: 1 },
      storageGb: { type: Number, required: true, min: 0 },
      dataOutGb: { type: Number, required: true, min: 0 },
      osControlNeeded: { type: Boolean, default: false },
      dataOnCampus: { type: Boolean, default: false },
      trafficCurve: {
        type: [Number],
        required: true,
        validate: {
          validator: (arr) => Array.isArray(arr) && arr.length === 24,
          message: "trafficCurve must have exactly 24 hourly values",
        },
      },
    },
    estimate: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const Scenario = mongoose.model("Scenario", ScenarioSchema);

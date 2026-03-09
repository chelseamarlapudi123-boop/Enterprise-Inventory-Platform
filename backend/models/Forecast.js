const mongoose = require("mongoose");

const forecastSchema = new mongoose.Schema(
  {
    branch: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    lookbackDays: { type: Number, default: 30, min: 1 },
    avgDailySales: { type: Number, required: true, min: 0 },
    projectedDemandNext7Days: { type: Number, required: true, min: 0 },
    currentStock: { type: Number, required: true, min: 0 },
    daysOfCover: { type: Number, required: true, min: 0 },
    reorderSuggestion: { type: Number, required: true, min: 0 },
    calculatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

forecastSchema.index({ branch: 1, product: 1 }, { unique: true });

module.exports = mongoose.model("Forecast", forecastSchema);

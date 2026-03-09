const mongoose = require("mongoose");

const branchSchema = new mongoose.Schema(
  {
    branchName: { type: String, required: true, trim: true },
    location: { type: String, required: true, trim: true },
    manager: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    contactNumber: { type: String, required: true, trim: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

branchSchema.index({ manager: 1 }, { unique: true, sparse: true });

module.exports = mongoose.model("Branch", branchSchema);


const mongoose = require("mongoose");

const settlementSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Group",
      required: true
    },

    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    paidTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    amount: {
      type: Number,
      required: true,
      min: 0.01
    },

    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    }
  },
  { timestamps: true }
);

// A user cannot pay themselves
settlementSchema.pre("validate", function () {
  if (this.paidBy && this.paidTo &&
      this.paidBy.toString() === this.paidTo.toString()) {
    this.invalidate("paidTo", "Payer and recipient must be different users");
  }
});

module.exports = mongoose.model("Settlement", settlementSchema);

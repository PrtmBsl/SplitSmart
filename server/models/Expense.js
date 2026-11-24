// old schema 
// const mongoose = require("mongoose");

// const expenseSchema = new mongoose.Schema(
//   {
//     description: {
//       type: String,
//       required: true
//     },
//     amount: {
//       type: Number,
//       required: true
//     },
//     group: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Group",
//       required: true
//     },
//     paidBy: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "User",
//       required: true
//     },
//     splitBetween: [
//       {
//         type: mongoose.Schema.Types.ObjectId,
//         ref: "User"
//       }
//     ]
//   },
//   { timestamps: true }
// );

// module.exports = mongoose.model("Expense", expenseSchema);

const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema(
  {
    description: {
      type: String,
      required: true
    },
    amount: {
      type: Number,
      required: true
    },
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
    splitType: {
      type: String,
      enum: ["equal", "exact", "percentage"],
      default: "equal"
    },
    splits: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User"
        },
        amount: Number,      // for exact split
        percentage: Number   // for percentage split
      }
    ]
  },
  { timestamps: true }
);

module.exports = mongoose.model("Expense", expenseSchema);
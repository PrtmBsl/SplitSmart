const Expense = require("../models/Expense");

//exports.createExpense = async (req, res) => {
//   try {
//     const { description, amount, groupId, splitBetween } = req.body;

//     const expense = new Expense({
//       description,
//       amount,
//       group: groupId,
//       paidBy: req.user.id,
//       splitBetween
//     });

//     await expense.save();

//     res.status(201).json(expense);
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// };

// exports.getGroupExpenses = async (req, res) => {
//   try {
//     const expenses = await Expense.find({
//       group: req.params.groupId
//     })
//       .populate("paidBy", "name email")
//       .populate("splitBetween", "name email");

//     res.json(expenses);
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// };

// new logic to support different split types (equal, exact, percentage)
exports.createExpense = async (req, res) => {
  try {
    const { description, amount, groupId, splitType, splits } = req.body;

    let finalSplits = [];

    if (splitType === "equal") {
      const equalShare = amount / splits.length;

      finalSplits = splits.map(userId => ({
        user: userId,
        amount: equalShare
      }));

    } else if (splitType === "exact") {

      const total = splits.reduce((sum, s) => sum + s.amount, 0);
      if (total !== amount) {
        return res.status(400).json({ message: "Exact amounts do not match total amount" });
      }

      finalSplits = splits;

    } else if (splitType === "percentage") {

      const totalPercent = splits.reduce((sum, s) => sum + s.percentage, 0);
      if (totalPercent !== 100) {
        return res.status(400).json({ message: "Percentages must sum to 100" });
      }

      finalSplits = splits.map(s => ({
        user: s.user,
        amount: (amount * s.percentage) / 100
      }));

    } else {
      return res.status(400).json({ message: "Invalid split type" });
    }

    const expense = new Expense({
      description,
      amount,
      group: groupId,
      paidBy: req.user.id,
      splitType,
      splits: finalSplits
    });

    await expense.save();

    res.status(201).json(expense);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getGroupExpenses = async (req, res) => {
  try {
    const { groupId } = req.params;

    const expenses = await Expense.find({ group: groupId })
      .populate("paidBy", "name email")
      .populate("group", "name")
      .populate("splits.user", "name email");

    res.status(200).json(expenses);
  } catch (error) {
    res.status(500).json({
      message: "Error fetching group expenses",
      error: error.message
    });
  }
};
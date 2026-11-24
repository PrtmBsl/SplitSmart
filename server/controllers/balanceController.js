// const Expense = require("../models/Expense");

// exports.getGroupBalances = async (req, res) => {
//   try {
//     const { groupId } = req.params;

//     const expenses = await Expense.find({ group: groupId });

//     const balances = {}; 
//     // balances[userA][userB] = amount A owes B

//     expenses.forEach((exp) => {
//       const splitCount = exp.splitBetween.length;
//       const share = exp.amount / splitCount;
//       const payer = exp.paidBy.toString();

//       exp.splitBetween.forEach((userId) => {
//         const debtor = userId.toString();

//         if (debtor === payer) return;

//         if (!balances[debtor]) balances[debtor] = {};
//         if (!balances[debtor][payer]) balances[debtor][payer] = 0;

//         balances[debtor][payer] += share;
//       });
//     });

//     res.json(balances);
//   } catch (err) {
//     res.status(500).json({ error: err.message });
//   }
// };
//this wsa old logic 
// now new balance controller logic
const Expense = require("../models/Expense");

exports.getGroupBalances = async (req, res) => {
  try {
    const { groupId } = req.params;

    const expenses = await Expense.find({ group: groupId })
      .populate("paidBy", "name email")
      .populate("splits.user", "name email");

    const netBalances = {};
    const userMap = {};

    // -----------------------------
    // 1️⃣ Calculate Net Balances
    // -----------------------------
    expenses.forEach((exp) => {
      const payerId = exp.paidBy._id.toString();

      // store payer info
      userMap[payerId] = exp.paidBy;

      if (!netBalances[payerId]) netBalances[payerId] = 0;

      // payer initially gets full amount
      netBalances[payerId] += exp.amount;

      // subtract each participant's share
      (exp.splits || []).forEach((split) => {
        if (!split.user) return;

        const userId = split.user._id.toString();

        userMap[userId] = split.user;

        if (!netBalances[userId]) netBalances[userId] = 0;

        // subtract stored split amount
        netBalances[userId] -= split.amount || 0;
      });
    });

    // -----------------------------
    // 2️⃣ Separate Creditors & Debtors
    // -----------------------------
    const creditors = [];
    const debtors = [];

    Object.keys(netBalances).forEach((userId) => {
      const amount = Number(netBalances[userId].toFixed(2)); // rounding safety
      netBalances[userId] = amount;

      if (amount > 0) {
        creditors.push({ userId, amount });
      } else if (amount < 0) {
        debtors.push({ userId, amount: -amount });
      }
    });

    // -----------------------------
    // 3️⃣ Greedy Settlement
    // -----------------------------
    const settlements = [];

    let i = 0;
    let j = 0;

    while (i < debtors.length && j < creditors.length) {
      const settleAmount = Math.min(
        debtors[i].amount,
        creditors[j].amount
      );

      settlements.push({
        from: {
          id: debtors[i].userId,
          name: userMap[debtors[i].userId]?.name,
        },
        to: {
          id: creditors[j].userId,
          name: userMap[creditors[j].userId]?.name,
        },
        amount: Number(settleAmount.toFixed(2)),
      });

      debtors[i].amount -= settleAmount;
      creditors[j].amount -= settleAmount;

      if (debtors[i].amount === 0) i++;
      if (creditors[j].amount === 0) j++;
    }

    // -----------------------------
    // 4️⃣ Final Response
    // -----------------------------
    res.status(200).json({
      netBalances,
      settlements,
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
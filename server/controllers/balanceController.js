
const mongoose = require("mongoose");
const Expense = require("../models/Expense");
const Group = require("../models/Group");

exports.getGroupBalances = async (req, res) => {
  try {
    const { groupId } = req.params;

    // 1. Validate group ID
    if (!mongoose.Types.ObjectId.isValid(groupId)) {
      return res.status(400).json({
        message: "Invalid group ID"
      });
    }

    // 2. Check whether the group exists
    const group = await Group.findById(groupId);

    if (!group) {
      return res.status(404).json({
        message: "Group not found"
      });
    }

    // 3. Ensure the requesting user belongs to the group
    const isMember = group.members.some(
      (memberId) => memberId.toString() === req.user.id.toString()
    );

    if (!isMember) {
      return res.status(403).json({
        message: "You are not authorized to view these balances"
      });
    }

    // 4. Fetch all group expenses
    const expenses = await Expense.find({ group: groupId })
      .populate("paidBy", "name email")
      .populate("splits.user", "name email");

    // Store balances as integer paise to avoid floating-point errors
    const netBalances = {};
    const userMap = {};

    expenses.forEach((expense) => {
      if (!expense.paidBy) {
        throw new Error("An expense has a missing payer");
      }

      const payerId = expense.paidBy._id.toString();
      const expenseCents = Math.round(expense.amount * 100);

      userMap[payerId] = expense.paidBy;

      if (!netBalances[payerId]) {
        netBalances[payerId] = 0;
      }

      // The person who paid gets credited
      netBalances[payerId] += expenseCents;

      // Each participant gets debited their share
      (expense.splits || []).forEach((split) => {
        if (!split.user) {
          throw new Error("An expense has a split with a missing user");
        }

        const userId = split.user._id.toString();
        const splitCents = Math.round(split.amount * 100);

        userMap[userId] = split.user;

        if (!netBalances[userId]) {
          netBalances[userId] = 0;
        }

        netBalances[userId] -= splitCents;
      });
    });

    // 5. Convert balances into creditors and debtors
    const creditors = [];
    const debtors = [];

    let totalNetBalance = 0;

    Object.keys(netBalances).forEach((userId) => {
      const cents = netBalances[userId];

      totalNetBalance += cents;

      if (cents > 0) {
        creditors.push({
          userId,
          amount: cents
        });
      } else if (cents < 0) {
        debtors.push({
          userId,
          amount: -cents
        });
      }
    });

    // All valid expense splits should balance to zero
    if (totalNetBalance !== 0) {
      return res.status(409).json({
        message: "Expense split data is inconsistent. Unable to calculate settlements."
      });
    }

    // 6. Generate settlement transactions
    const settlements = [];

    let i = 0;
    let j = 0;

    while (i < debtors.length && j < creditors.length) {
      const settleCents = Math.min(
        debtors[i].amount,
        creditors[j].amount
      );

      settlements.push({
        from: {
          id: debtors[i].userId,
          name: userMap[debtors[i].userId]?.name
        },
        to: {
          id: creditors[j].userId,
          name: userMap[creditors[j].userId]?.name
        },
        amount: settleCents / 100
      });

      debtors[i].amount -= settleCents;
      creditors[j].amount -= settleCents;

      if (debtors[i].amount === 0) {
        i++;
      }

      if (creditors[j].amount === 0) {
        j++;
      }
    }

    // 7. Convert net balances from paise back to rupees
    const formattedBalances = {};

    Object.keys(netBalances).forEach((userId) => {
      formattedBalances[userId] = netBalances[userId] / 100;
    });

    return res.status(200).json({
      netBalances: formattedBalances,
      settlements
    });

  } catch (err) {
    console.error("Get group balances error:", err.message);

    return res.status(500).json({
      message: "Server error while calculating group balances"
    });
  }
};

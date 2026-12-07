
const mongoose = require("mongoose");

const Expense = require("../models/Expense");
const Group = require("../models/Group");
const Settlement = require("../models/Settlement");

exports.getGroupBalances = async (req, res) => {
  try {
    const { groupId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(groupId)) {
      return res.status(400).json({ message: "Invalid group ID" });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ message: "Group not found" });
    }

    const isMember = group.members.some(
      (memberId) => memberId.toString() === req.user.id.toString()
    );

    if (!isMember) {
      return res.status(403).json({
        message: "You are not authorized to view these balances"
      });
    }

    const expenses = await Expense.find({ group: groupId })
      .populate("paidBy", "name email")
      .populate("splits.user", "name email");

    const previousSettlements = await Settlement.find({ group: groupId })
      .populate("paidBy", "name email")
      .populate("paidTo", "name email");

    const netBalances = {};
    const userMap = {};

    const updateBalance = (user, amount) => {
      if (!user) throw new Error("Missing user in financial record");

      const userId = user._id.toString();

      if (netBalances[userId] === undefined) {
        netBalances[userId] = 0;
      }

      netBalances[userId] += amount;
      userMap[userId] = user;
    };

    // Account for expenses
    expenses.forEach((expense) => {
      updateBalance(
        expense.paidBy,
        Math.round(expense.amount * 100)
      );

      (expense.splits || []).forEach((split) => {
        updateBalance(
          split.user,
          -Math.round(split.amount * 100)
        );
      });
    });

    // Account for payments already made
    previousSettlements.forEach((payment) => {
      const amount = Math.round(payment.amount * 100);

      // Payer's outstanding debt decreases
      updateBalance(payment.paidBy, amount);

      // Recipient's outstanding credit decreases
      updateBalance(payment.paidTo, -amount);
    });

    const creditors = [];
    const debtors = [];
    let totalNetBalance = 0;

    Object.keys(netBalances).forEach((userId) => {
      const cents = netBalances[userId];
      totalNetBalance += cents;

      if (cents > 0) {
        creditors.push({ userId, amount: cents });
      } else if (cents < 0) {
        debtors.push({ userId, amount: -cents });
      }
    });

    if (totalNetBalance !== 0) {
      return res.status(409).json({
        message: "Expense and payment data is inconsistent. Unable to calculate balances."
      });
    }

    // Generate optimized settlement suggestions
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

      if (debtors[i].amount === 0) i++;
      if (creditors[j].amount === 0) j++;
    }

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

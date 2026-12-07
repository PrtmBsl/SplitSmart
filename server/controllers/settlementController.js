
const mongoose = require("mongoose");

const Group = require("../models/Group");
const Expense = require("../models/Expense");
const Settlement = require("../models/Settlement");

// Calculate current net balances in integer paise
const calculateNetBalances = async (groupId) => {
  const expenses = await Expense.find({ group: groupId });
  const previousSettlements = await Settlement.find({ group: groupId });

  const netBalances = {};

  const updateBalance = (userId, amount) => {
    const id = userId.toString();

    if (netBalances[id] === undefined) {
      netBalances[id] = 0;
    }

    netBalances[id] += amount;
  };

  // Account for all expenses
  expenses.forEach((expense) => {
    if (!expense.paidBy) {
      throw new Error("An expense has a missing payer");
    }

    const payerId = expense.paidBy.toString();

    updateBalance(
      payerId,
      Math.round(expense.amount * 100)
    );

    (expense.splits || []).forEach((split) => {
      if (!split.user) {
        throw new Error("An expense has a missing split user");
      }

      updateBalance(
        split.user,
        -Math.round(split.amount * 100)
      );
    });
  });

  // Account for previously recorded payments
  previousSettlements.forEach((payment) => {
    updateBalance(
      payment.paidBy,
      Math.round(payment.amount * 100)
    );

    updateBalance(
      payment.paidTo,
      -Math.round(payment.amount * 100)
    );
  });

  return netBalances;
};


// RECORD A PAYMENT
exports.recordSettlement = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { paidBy, paidTo, amount } = req.body;

    // Validate group ID
    if (!mongoose.Types.ObjectId.isValid(groupId)) {
      return res.status(400).json({
        message: "Invalid group ID"
      });
    }

    // Validate user IDs
    if (
      !mongoose.Types.ObjectId.isValid(paidBy) ||
      !mongoose.Types.ObjectId.isValid(paidTo)
    ) {
      return res.status(400).json({
        message: "Invalid payer or recipient ID"
      });
    }

    if (paidBy === paidTo) {
      return res.status(400).json({
        message: "Payer and recipient must be different"
      });
    }

    // Validate amount
    const paymentAmount = Number(amount);

    if (
      !Number.isFinite(paymentAmount) ||
      paymentAmount <= 0 ||
      Math.abs(paymentAmount * 100 - Math.round(paymentAmount * 100)) > 0.000001
    ) {
      return res.status(400).json({
        message: "Enter a valid positive amount with at most two decimal places"
      });
    }

    const paymentCents = Math.round(paymentAmount * 100);

    // Check group existence
    const group = await Group.findById(groupId);

    if (!group) {
      return res.status(404).json({
        message: "Group not found"
      });
    }

    // Check whether the person recording the payment belongs to the group
    const isRecorderMember = group.members.some(
      (id) => id.toString() === req.user.id.toString()
    );

    if (!isRecorderMember) {
      return res.status(403).json({
        message: "You are not authorized to record payments for this group"
      });
    }

    // Check whether both payer and recipient belong to the group
    const memberIds = group.members.map((id) => id.toString());

    if (
      !memberIds.includes(paidBy) ||
      !memberIds.includes(paidTo)
    ) {
      return res.status(400).json({
        message: "Payer and recipient must both belong to this group"
      });
    }

    // Calculate balances after all previous expenses and payments
    const netBalances = await calculateNetBalances(groupId);

    const payerBalance = netBalances[paidBy] || 0;
    const recipientBalance = netBalances[paidTo] || 0;

    // The payer must currently owe money
    if (payerBalance >= 0) {
      return res.status(400).json({
        message: "The selected payer does not currently owe money"
      });
    }

    // The recipient must currently be owed money
    if (recipientBalance <= 0) {
      return res.status(400).json({
        message: "The selected recipient is not currently owed money"
      });
    }

    // Prevent recording more than the outstanding amount
    const maximumPayment = Math.min(
      -payerBalance,
      recipientBalance
    );

    if (paymentCents > maximumPayment) {
      return res.status(400).json({
        message: `Payment exceeds the maximum outstanding amount of ₹${(maximumPayment / 100).toFixed(2)}`
      });
    }

    // Save the payment
    const settlement = new Settlement({
      group: groupId,
      paidBy,
      paidTo,
      amount: paymentCents / 100,
      recordedBy: req.user.id
    });

    await settlement.save();

    const populatedSettlement = await Settlement.findById(settlement._id)
      .populate("paidBy", "name email")
      .populate("paidTo", "name email")
      .populate("recordedBy", "name email");

    return res.status(201).json({
      message: "Payment recorded successfully",
      settlement: populatedSettlement
    });

  } catch (err) {
    console.error("Record settlement error:", err.message);

    return res.status(500).json({
      message: "Server error while recording payment"
    });
  }
};


// GET GROUP SETTLEMENT HISTORY
exports.getGroupSettlements = async (req, res) => {
  try {
    const { groupId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(groupId)) {
      return res.status(400).json({
        message: "Invalid group ID"
      });
    }

    const group = await Group.findById(groupId);

    if (!group) {
      return res.status(404).json({
        message: "Group not found"
      });
    }

    const isMember = group.members.some(
      (id) => id.toString() === req.user.id.toString()
    );

    if (!isMember) {
      return res.status(403).json({
        message: "You are not authorized to view these payments"
      });
    }

    const settlements = await Settlement.find({ group: groupId })
      .populate("paidBy", "name email")
      .populate("paidTo", "name email")
      .populate("recordedBy", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json(settlements);

  } catch (err) {
    console.error("Get settlement history error:", err.message);

    return res.status(500).json({
      message: "Server error while retrieving payment history"
    });
  }
};

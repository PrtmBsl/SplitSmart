
const mongoose = require("mongoose");
const Expense = require("../models/Expense");
const Group = require("../models/Group");

// CREATE EXPENSE
exports.createExpense = async (req, res) => {
  try {
    const {
      description,
      amount,
      groupId,
      splitType = "equal",
      splits
    } = req.body;

    // 1. Validate basic expense details
    if (
      typeof description !== "string" ||
      !description.trim() ||
      typeof amount !== "number" ||
      !Number.isFinite(amount) ||
      amount <= 0 ||
      !groupId
    ) {
      return res.status(400).json({
        message: "Valid description, amount, and group ID are required"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(groupId)) {
      return res.status(400).json({
        message: "Invalid group ID"
      });
    }

    const amountInCents = Math.round(amount * 100);

    if (amountInCents <= 0) {
      return res.status(400).json({
        message: "Expense amount must be at least 0.01"
      });
    }

    // 2. Verify group exists
    const group = await Group.findById(groupId);

    if (!group) {
      return res.status(404).json({
        message: "Group not found"
      });
    }

    // 3. Verify logged-in user belongs to the group
    const isMember = group.members.some(
      (memberId) => memberId.toString() === req.user.id.toString()
    );

    if (!isMember) {
      return res.status(403).json({
        message: "You are not a member of this group"
      });
    }

    // 4. Validate split type
    if (!["equal", "exact", "percentage"].includes(splitType)) {
      return res.status(400).json({
        message: "Invalid split type"
      });
    }

    if (!Array.isArray(splits) || splits.length === 0) {
      return res.status(400).json({
        message: "At least one participant is required"
      });
    }

    // 5. Normalize split participants
    const participants = splits.map((split) => {
      if (splitType === "equal") {
        return split;
      }

      return split?.user;
    });

    // Validate participant IDs
    const invalidIds = participants.filter(
      (id) =>
        typeof id !== "string" ||
        !mongoose.Types.ObjectId.isValid(id)
    );

    if (invalidIds.length > 0) {
      return res.status(400).json({
        message: "One or more participant IDs are invalid"
      });
    }

    // Prevent duplicate participants
    const uniqueParticipants = new Set(
      participants.map((id) => id.toString())
    );

    if (uniqueParticipants.size !== participants.length) {
      return res.status(400).json({
        message: "Duplicate participants are not allowed"
      });
    }

    // 6. Verify all participants belong to the group
    const groupMemberIds = new Set(
      group.members.map((id) => id.toString())
    );

    const nonMembers = participants.filter(
      (id) => !groupMemberIds.has(id.toString())
    );

    if (nonMembers.length > 0) {
      return res.status(400).json({
        message: "All expense participants must belong to the group"
      });
    }

    let finalSplits = [];

    // 7. EQUAL SPLIT
    if (splitType === "equal") {
      const participantCount = participants.length;

      const baseShare = Math.floor(
        amountInCents / participantCount
      );

      const remainder = amountInCents % participantCount;

      finalSplits = participants.map((userId, index) => ({
        user: userId,
        amount: (baseShare + (index < remainder ? 1 : 0)) / 100
      }));
    }

    // 8. EXACT SPLIT
    else if (splitType === "exact") {
      const validAmounts = splits.every(
        (split) =>
          typeof split.amount === "number" &&
          Number.isFinite(split.amount) &&
          split.amount >= 0
      );

      if (!validAmounts) {
        return res.status(400).json({
          message: "Every participant must have a valid split amount"
        });
      }

      const totalCents = splits.reduce(
        (sum, split) => sum + Math.round(split.amount * 100),
        0
      );

      if (totalCents !== amountInCents) {
        return res.status(400).json({
          message: "Exact split amounts must equal the total expense"
        });
      }

      finalSplits = splits.map((split) => ({
        user: split.user,
        amount: Math.round(split.amount * 100) / 100
      }));
    }

    // 9. PERCENTAGE SPLIT
    else if (splitType === "percentage") {
      const validPercentages = splits.every(
        (split) =>
          typeof split.percentage === "number" &&
          Number.isFinite(split.percentage) &&
          split.percentage >= 0
      );

      if (!validPercentages) {
        return res.status(400).json({
          message: "Every participant must have a valid percentage"
        });
      }

      const totalPercentage = splits.reduce(
        (sum, split) => sum + split.percentage,
        0
      );

      if (Math.abs(totalPercentage - 100) > 0.01) {
        return res.status(400).json({
          message: "Percentages must add up to 100"
        });
      }

      // Calculate raw shares in cents, normalizing tiny
      // percentage rounding differences.
      const rawShares = splits.map((split) => {
        const rawCents =
          (amountInCents * split.percentage) / totalPercentage;

        return {
          user: split.user,
          cents: Math.floor(rawCents),
          remainder: rawCents - Math.floor(rawCents)
        };
      });

      // Distribute remaining cents by largest fractional remainder
      const allocatedCents = rawShares.reduce(
        (sum, share) => sum + share.cents,
        0
      );

      let remainingCents = amountInCents - allocatedCents;

      const remainderOrder = [...rawShares.keys()].sort(
        (a, b) => rawShares[b].remainder - rawShares[a].remainder
      );

      for (let i = 0; i < remainingCents; i++) {
        rawShares[remainderOrder[i]].cents += 1;
      }

      finalSplits = rawShares.map((share) => ({
        user: share.user,
        amount: share.cents / 100
      }));
    }

    // 10. Save expense
    const expense = new Expense({
      description: description.trim(),
      amount: amountInCents / 100,
      group: groupId,
      paidBy: req.user.id,
      splitType,
      splits: finalSplits
    });

    await expense.save();

    return res.status(201).json({
      message: "Expense created successfully",
      expense
    });

  } catch (err) {
    console.error("Create expense error:", err.message);

    return res.status(500).json({
      message: "Server error while creating expense"
    });
  }
};


// GET EXPENSES FOR A GROUP
exports.getGroupExpenses = async (req, res) => {
  try {
    const { groupId } = req.params;

    // Validate group ID
    if (!mongoose.Types.ObjectId.isValid(groupId)) {
      return res.status(400).json({
        message: "Invalid group ID"
      });
    }

    // Verify group exists
    const group = await Group.findById(groupId);

    if (!group) {
      return res.status(404).json({
        message: "Group not found"
      });
    }

    // Verify membership before returning expenses
    const isMember = group.members.some(
      (memberId) => memberId.toString() === req.user.id.toString()
    );

    if (!isMember) {
      return res.status(403).json({
        message: "You are not authorized to view these expenses"
      });
    }

    const expenses = await Expense.find({ group: groupId })
      .populate("paidBy", "name email")
      .populate("group", "name")
      .populate("splits.user", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json(expenses);

  } catch (err) {
    console.error("Get group expenses error:", err.message);

    return res.status(500).json({
      message: "Server error while fetching expenses"
    });
  }
};

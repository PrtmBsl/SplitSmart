
const mongoose = require("mongoose");
const Group = require("../models/Group");
const User = require("../models/User");

// CREATE GROUP
exports.createGroup = async (req, res) => {
  try {
    const { name, members = [] } = req.body;

    // Validate group name
    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        message: "A valid group name is required"
      });
    }

    // Validate members input
    if (!Array.isArray(members)) {
      return res.status(400).json({
        message: "Members must be provided as an array"
      });
    }

    // Validate member IDs
    const invalidIds = members.filter(
      (id) => !mongoose.Types.ObjectId.isValid(id)
    );

    if (invalidIds.length > 0) {
      return res.status(400).json({
        message: "One or more member IDs are invalid"
      });
    }

    // Remove duplicate members and include creator
    const memberIds = [
      ...new Set([
        ...members.map((id) => id.toString()),
        req.user.id.toString()
      ])
    ];

    // Verify that all members exist
    const existingUsers = await User.find({
      _id: { $in: memberIds }
    }).select("_id");

    if (existingUsers.length !== memberIds.length) {
      return res.status(400).json({
        message: "One or more users do not exist"
      });
    }

    // Create group
    const group = new Group({
      name: name.trim(),
      members: memberIds,
      createdBy: req.user.id
    });

    await group.save();

    return res.status(201).json({
      message: "Group created successfully",
      group
    });

  } catch (err) {
    console.error("Create group error:", err.message);

    return res.status(500).json({
      message: "Server error while creating group"
    });
  }
};


// GET USER GROUPS
exports.getGroups = async (req, res) => {
  try {
    // Only return groups in which the logged-in user is a member
    const groups = await Group.find({
      members: req.user.id
    })
    .populate("members", "name email")
    .sort({ createdAt: -1 });

    return res.status(200).json(groups);

  } catch (err) {
    console.error("Get groups error:", err.message);

    return res.status(500).json({
      message: "Server error while fetching groups"
    });
  }
};

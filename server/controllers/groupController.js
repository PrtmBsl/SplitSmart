const Group = require("../models/Group");

// CREATE GROUP
exports.createGroup = async (req, res) => {
  try {
    const { name, members } = req.body;

    // Ensure members is an array
    const membersList = Array.isArray(members) ? members : [];

    const group = new Group({
      name,
      members: [...membersList, req.user.id],
      createdBy: req.user.id
    });

    await group.save();

    res.status(201).json(group);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET USER GROUPS
exports.getGroups = async (req, res) => {
  try {
    const groups = await Group.find({
      members: req.user.id
    });

    res.json(groups);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

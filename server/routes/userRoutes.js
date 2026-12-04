
const express = require("express");
const router = express.Router();

const User = require("../models/User");
const auth = require("../middleware/authMiddleware");

// GET LOGGED-IN USER
router.get("/me", auth, (req, res) => {
  res.json({ userId: req.user.id });
});

// SEARCH FOR A USER BY EMAIL
router.get("/search", auth, async (req, res) => {
  try {
    const email = req.query.email?.trim().toLowerCase();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        message: "Please provide a valid email address"
      });
    }

    const user = await User.findOne({
      email,
      _id: { $ne: req.user.id }
    }).select("_id name email");

    if (!user) {
      return res.status(404).json({
        message: "No registered user found with this email"
      });
    }

    return res.status(200).json({ user });

  } catch (error) {
    console.error("User search error:", error);
    return res.status(500).json({
      message: "Server error while searching for user"
    });
  }
});

module.exports = router;

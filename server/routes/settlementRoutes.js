const express = require("express");
const router = express.Router();

const {
  recordSettlement,
  getGroupSettlements
} = require("../controllers/settlementController");

const authMiddleware = require("../middleware/authMiddleware");

// Record a payment
router.post("/:groupId", authMiddleware, recordSettlement);

// Get payment history for a group
router.get("/:groupId", authMiddleware, getGroupSettlements);

module.exports = router;
const express = require("express");
const router = express.Router();
const { getGroupBalances } = require("../controllers/balanceController");
const authMiddleware = require("../middleware/authMiddleware");

router.get("/:groupId", authMiddleware, getGroupBalances);

module.exports = router;

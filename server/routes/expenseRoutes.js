const express = require("express");
const router = express.Router();
const { createExpense, getGroupExpenses } = require("../controllers/expenseController");
const authMiddleware = require("../middleware/authMiddleware");

router.post("/create", authMiddleware, createExpense);
router.get("/:groupId", authMiddleware, getGroupExpenses);

module.exports = router;

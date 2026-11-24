const express = require("express");
const router = express.Router();
const auth = require("../middleware/authMiddleware");

router.get("/me", auth, (req, res) => {
  res.json({ userId: req.user.id });
});

module.exports = router;

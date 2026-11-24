const express = require("express");
const router = express.Router();

const { createGroup, getGroups } = require("../controllers/groupController");
const authMiddleware = require("../middleware/authMiddleware");

router.post("/create", authMiddleware, createGroup);
router.get("/", authMiddleware, getGroups);
// router.post("/create", (req, res) => {
//   res.send("CREATE ROUTE HIT");
// });

router.get("/test", (req, res) => {
  res.send("Group routes working");
});

module.exports = router;

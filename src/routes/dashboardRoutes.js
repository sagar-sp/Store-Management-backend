const express = require("express");
const router = express.Router();
const dashboardController = require("../controllers/dashboardController");
const { authenticateJWT } = require("../middleware/authMiddleware");

router.get("/stats", authenticateJWT, dashboardController.getDashboardStats);

module.exports = router;

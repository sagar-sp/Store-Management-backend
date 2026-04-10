const express = require("express");
const router = express.Router();
const inventoryController = require("../controllers/inventoryController");
const { authenticateJWT, authorizeRoles } = require("../middleware/authMiddleware");

router.get("/logs", authenticateJWT, inventoryController.getInventoryLogs);
router.post("/restock", authenticateJWT, authorizeRoles("Admin", "Staff"), inventoryController.restockProduct);
router.get("/low-stock", authenticateJWT, inventoryController.getLowStockAlerts);

module.exports = router;

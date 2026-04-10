const express = require("express");
const router = express.Router();
const orderController = require("../controllers/orderController");
const { authenticateJWT } = require("../middleware/authMiddleware");

router.get("/", authenticateJWT, orderController.getAllOrders);
router.get("/:id", authenticateJWT, orderController.getOrderById);
router.post("/", authenticateJWT, orderController.createOrder);
router.put("/:id/cancel", authenticateJWT, orderController.cancelOrder);

module.exports = router;

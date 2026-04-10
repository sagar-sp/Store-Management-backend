const express = require("express");
const router = express.Router();
const customerController = require("../controllers/customerController");
const { authenticateJWT } = require("../middleware/authMiddleware");

router.get("/", authenticateJWT, customerController.getAllCustomers);
router.get("/:id", authenticateJWT, customerController.getCustomerById);
router.post("/", authenticateJWT, customerController.createCustomer);
router.put("/:id", authenticateJWT, customerController.updateCustomer);
router.delete("/:id", authenticateJWT, customerController.deleteCustomer);

module.exports = router;

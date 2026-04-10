const express = require("express");
const { authenticateJWT } = require("../middleware/authMiddleware");
const { getMe } = require("../controllers/userController");

const router = express.Router();

router.get("/me", authenticateJWT, getMe);


module.exports = router;

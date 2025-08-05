const express = require("express");
const router = express.Router();
const User = require("../models/User");

// Tüm kullanıcıları getir ama adminleri hariç tut
router.get("/", async (req, res) => {
  try {
    const users = await User.find({ role: { $ne: "admin" } });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Kullanıcılar alınamadı", error });
  }
});

module.exports = router;

const express = require("express");
const router = express.Router();
const Status = require("../models/Status");

// ✅ Yeni status kaydı
router.post("/", async (req, res) => {
  try {
    const { studentId, date, defteriDuzensiz, gecikti, derseGelmedi } = req.body;

    // Aynı gün için tekrar kayıt varsa güncelle
    const existing = await Status.findOne({ studentId, date });
    if (existing) {
      existing.defteriDuzensiz = defteriDuzensiz;
      existing.gecikti = gecikti;
      existing.derseGelmedi = derseGelmedi;
      await existing.save();
      return res.json({ message: "✅ Güncelleme tamamlandı", status: existing });
    }

    const newStatus = new Status({
      studentId,
      date,
      defteriDuzensiz,
      gecikti,
      derseGelmedi
    });

    await newStatus.save();
    res.json({ message: "✅ Status əlavə edildi", status: newStatus });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Xəta baş verdi" });
  }
});

// ✅ Bir öğrencinin tüm statüleri
router.get("/:studentId", async (req, res) => {
  try {
    const statuses = await Status.find({ studentId: req.params.studentId });
    res.json(statuses);
  } catch (err) {
    res.status(500).json({ message: "Xəta baş verdi" });
  }
});

module.exports = router;

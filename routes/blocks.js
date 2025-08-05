const express = require("express");
const router = express.Router();
const Block = require("../models/Block");

router.post("/create", async (req, res) => {
  try {
    const { number, topic } = req.body;
    const newBlock = new Block({ number, topic });
    await newBlock.save();
    res.json({ message: "✅ Blok əlavə edildi", block: newBlock });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Blok yaratmaqda xəta" });
  }
});

// Əlavə et:
router.put("/reorder", async (req, res) => {
  try {
    const { blocks } = req.body; // [{ _id, position }]
    const bulkOps = blocks.map((block) => ({
      updateOne: {
        filter: { _id: block._id },
        update: { position: block.position },
      },
    }));

    await Block.bulkWrite(bulkOps);
    res.json({ message: "✅ Sıralama yadda saxlanıldı" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "❌ Sıralama xətası" });
  }
});

router.get("/", async (req, res) => {
  try {
    const blocks = await Block.find();
    res.json(blocks);
  } catch (err) {
    res.status(500).json({ message: "Bloklar tapılmadı" });
  }
});


module.exports = router;

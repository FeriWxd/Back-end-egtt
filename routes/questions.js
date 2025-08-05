const express = require("express");
const router = express.Router();
const multer = require("multer");
const { v4: uuidv4 } = require("uuid");
const streamifier = require("streamifier");

const cloudinary = require("../utils/cloudinary");
const Question = require("../models/Question");

const storage = multer.memoryStorage();
const upload = multer({ storage });

const uploadStreamAsync = (buffer, options) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) => {
      if (err) return reject(err);
      resolve(result);
    });
    streamifier.createReadStream(buffer).pipe(stream);
  });

router.post("/upload", upload.any(), async (req, res) => {
  try {
    const {
      questionType,
      difficulty,
      category,
      topic,
      group,
      blockNumber,
      correctAnswer,
      numericAnswer,
    } = req.body;

    // ✅ 1. Əsas yoxlamalar
    if (!topic || topic.trim() === "") {
      return res.status(400).json({ message: "Mövzu (topic) boş ola bilməz." });
    }

    const parsedBlock = parseInt(blockNumber);
    if (isNaN(parsedBlock)) {
      return res.status(400).json({ message: "Blok nömrəsi düzgün deyil." });
    }

    if (!["test", "open"].includes(questionType)) {
      return res.status(400).json({ message: "Yanlış sual tipi!" });
    }

    // ✅ 2. Eyni topic + blockNumber + group varsa error ver
    const existing = await Question.findOne({
      topic: topic.trim(),
      blockNumber: parsedBlock,
      type: group === "örnek" ? "example" : "homework",
    });

    if (existing) {
      return res.status(400).json({
        message: `Bu blok üçün artıq '${group}' tipində sual mövcuddur. Hər blok üçün yalnız 1 'örnek' və 1 'ev ödevi' sual ola bilər.`,
      });
    }

    // ✅ 3. Sual şəkli yoxlanır və yüklənir
    const questionFile = req.files.find((f) => f.fieldname === "questionImage");
    if (!questionFile) {
      return res.status(400).json({ message: "Sual şəkli yoxdur!" });
    }

    const uploadedQuestion = await uploadStreamAsync(questionFile.buffer, {
      folder: "questions",
      public_id: `q-${uuidv4()}`,
    });

    // ✅ 4. Cavab şəkilləri yüklənir (əgər testdirsə)
    let answerUrls = {};
    if (questionType === "test") {
      const variantKeys = ["A", "B", "C", "D", "E"];
      for (const key of variantKeys) {
        const file = req.files.find((f) => f.fieldname === `answerImage_${key}`);
        if (!file) {
          return res.status(400).json({ message: `Variant ${key} şəkli yoxdur!` });
        }
        const uploaded = await uploadStreamAsync(file.buffer, {
          folder: "answers",
          public_id: `a-${uuidv4()}-${key}`,
        });
        answerUrls[key] = uploaded.secure_url;
      }
    }

    // ✅ 5. Yeni sual obyektinin yaradılması
    const newQuestion = new Question({
      imageUrl: uploadedQuestion.secure_url,
      answerImageUrl:
        questionType === "test" ? answerUrls[correctAnswer] : numericAnswer,
      type: group === "örnek" ? "example" : "homework",
      difficulty: convertDifficulty(difficulty),
      category: convertCategory(category),
      topic: topic.trim(),
      blockNumber: parsedBlock,
      ...(questionType === "test" && {
        answerImage_A: answerUrls.A,
        answerImage_B: answerUrls.B,
        answerImage_C: answerUrls.C,
        answerImage_D: answerUrls.D,
        answerImage_E: answerUrls.E,
      }),
    });

    await newQuestion.save();
    res.json({ message: "✅ Sual əlavə edildi" });
  } catch (err) {
    console.error("❌ Upload error:", err);
    res.status(500).json({ message: "Server xətası", error: err.message });
  }
});

// Dərəcə çevrilməsi
function convertDifficulty(val) {
  const map = {
    kolay: "easy",
    orta: "medium",
    çətin: "hard",
    zor: "hard",
    hard: "hard",
    medium: "medium",
    easy: "easy",
  };
  return map[val] || "easy";
}

// Kateqoriya çevrilməsi
function convertCategory(val) {
  const map = {
    sayisal: "math",
    riyaziyyat: "math",
    geometri: "geometry",
    math: "math",
    geometry: "geometry",
  };
  return map[val] || "math";
}

// GET - Bütün sualları siyahıla
router.get("/", async (req, res) => {
  try {
    const questions = await Question.find().sort({ createdAt: -1 });
    res.json(questions);
  } catch (err) {
    console.error("❌ Sualları çəkmək mümkün olmadı:", err);
    res.status(500).json({ message: "Server xətası" });
  }
});

router.delete("/delete-topic/:topic", async (req, res) => {
  try {
    const { topic } = req.params;
    await Question.deleteMany({ topic });
    res.json({ message: `Mövzu '${topic}' və bütün sualları silindi` });
  } catch (err) {
    console.error("❌ Mövzu silinərkən xəta:", err);
    res.status(500).json({ error: "Mövzu silinərkən xəta baş verdi" });
  }
});

router.delete("/delete-block/:topic/:blockNumber", async (req, res) => {
  try {
    const { topic, blockNumber } = req.params;
    await Question.deleteMany({ topic, blockNumber: parseInt(blockNumber) });
    res.json({ message: `Mövzu '${topic}' içindəki Blok ${blockNumber} silindi` });
  } catch (err) {
    console.error("❌ Blok silinərkən xəta:", err);
    res.status(500).json({ error: "Blok silinərkən xəta baş verdi" });
  }
});

// DELETE /api/questions/:id
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    await Question.findByIdAndDelete(id);
    res.json({ message: "Sual silindi" });
  } catch (err) {
    console.error("❌ Sual silinərkən xəta:", err);
    res.status(500).json({ error: "Sual silinərkən xəta baş verdi" });
  }
});

module.exports = router;

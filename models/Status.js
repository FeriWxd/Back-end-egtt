const mongoose = require("mongoose");

const statusSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  date: { type: String, required: true }, // Günlük kayıt için format: YYYY-MM-DD
  defteriDuzensiz: { type: Boolean, default: false },
  gecikti: { type: Boolean, default: false },
  derseGelmedi: { type: Boolean, default: false }
});

module.exports = mongoose.model("Status", statusSchema);

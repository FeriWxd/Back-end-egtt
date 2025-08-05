const mongoose = require("mongoose");

const blockSchema = new mongoose.Schema({
  number: { type: Number, required: true }, // məsələn: 1, 2, 3
  topic: { type: String, required: true },
  position: { type: Number, default: 0 }, // məsələn: "Ədədlər"
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Block", blockSchema);

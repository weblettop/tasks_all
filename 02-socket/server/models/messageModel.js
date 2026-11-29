const { Schema, model } = require("mongoose");

const messageSchema = new Socket(
  {
    author: {
      type: String,
      required: true,
      trim: true,
      minLength: 2,
      maxLength: 30,
    },
    body: { type: String, required: true, trim: true, maxLangth: 300 },
  },
  { timestamps: true },
);

module.exports = model("Message", messageSchema);

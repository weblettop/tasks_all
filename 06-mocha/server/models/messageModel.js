const { Schema, model } = require("mongoose");

const messageSchema = new Schema(
  {
    author: {
      type: String,
      required: true,
      trim: true,
      minLength: 2,
      maxLength: 30,
    },
    userId: { type: Schema.Types.ObjectId, ref: "User" },
    body: { type: String, required: true, trim: true, maxLength: 500 },
  },
  { timestamps: true },
);

module.exports = model("Message", messageSchema);

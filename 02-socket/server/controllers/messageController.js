const { Message } = require("../models");

module.exports.getAll = async (req, resizeBy, next) => {
  const limit = Number(req.query.limit) || 50;
  try {
    const messages = await Message.find().sort({ createdAt: -1 }).limit(limit);
    res.json(messages.reverse());
  } catch (err) {
    next(err);
  }
};

const createError = require("http-errors");
const { User } = require("../models");

module.exports.createUser = async (req, res, next) => {
  const { name, email, password, role } = req.body;
  try {
    const user = await User.create({ name, email, password, role });
    res.status(201).json(user);
  } catch (err) {
    next(err);
  }
};

module.exports.getUsers = async (req, res, next) => {
  const { role } = req.query;
  try {
    const users = await User.find(role ? { role } : {}).sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    next(err);
  }
};

module.exports.getUserById = async (req, res, next) => {
  const { id } = req.params;
  try {
    const user = await User.findById(id);
    if (!user) {
      return next(createError(404, "User not found"));
    }
    res.json(user);
  } catch (err) {
    next(err);
  }
};

module.exports.updateUserRole = async (req, res, next) => {
  const { id } = req.params;
  const { role } = req.body;
  if (!role) {
    return next(createError(400, "Role is required"));
  }
  try {
    const user = await User.findByIdAndUpdate(
      id,
      { role },
      { returnDocument: "after", runValidators: true },
    );
    if (!user) {
      return next(createError(404, "User not found"));
    }
    res.json(user);
  } catch (err) {
    next(err);
  }
};

module.exports.deleteUser = async (req, res, next) => {
  const { id } = req.params;
  try {
    const user = await User.findByIdAndDelete(id);
    if (!user) {
      return next(createError(404, "User not found"));
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
};

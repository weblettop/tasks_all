const jwt = require("jsonwebtoken");
const createError = require("http-errors");
const { User } = require("../models");
const { JWT_SECRET, ACCESS_TOKEN_TIME } = require("../constants");

// {payload} + секрет => AccessToken "xxxxx.yyyyy.zzzzz"
const createAccessToken = (user) =>
  jwt.sign(
    { userId: user._id, name: user.name, role: user.role },
    JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_TIME },
  );

module.exports.registration = async (req, res, next) => {
  const { name, email, password } = req.body;
  try {
    const user = await User.create({ name, email, password });
    res.status(201).send({ user, token: createAccessToken(user) });
  } catch (err) {
    next(err);
  }
};

module.exports.login = async (req, res, next) => {
  const { email, password } = req.body;
  try {
    if (!email || !password) {
      throw createError(400, "Email and password are required");
    }
    const user = await User.findOne({ email: String(email).toLowerCase() }).select(
      "+password",
    );
    if (!user || !(await user.comparePassword(String(password)))) {
      throw createError(401, "Invalid email or password");
    }
    res.send({ user, token: createAccessToken(user) });
  } catch (err) {
    next(err);
  }
};

// дані з токена вже в req.tokenData (checkToken)
module.exports.me = async (req, res, next) => {
  const { userId } = req.tokenData;
  try {
    const user = await User.findById(userId);
    if (!user) {
      throw createError(404, "User not found");
    }
    res.send(user);
  } catch (err) {
    next(err);
  }
};

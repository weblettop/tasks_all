const jwt = require("jsonwebtoken");
const createError = require("http-errors");
const { JWT_SECRET } = require("../constants");

// headers: { Authorization: <accessToken> } => verify => req.tokenData = {payload}
module.exports = (req, res, next) => {
  const accessToken = req.headers.authorization;
  if (!accessToken) {
    return next(createError(401, "Need token"));
  }
  try {
    req.tokenData = jwt.verify(accessToken, JWT_SECRET);
    next();
  } catch {
    next(createError(401, "Invalid or expired token"));
  }
};

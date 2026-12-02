const mongoose = require("mongoose");

module.exports.mongooseErrorHandler = (err, req, res, next) => {
  if (err instanceof mongoose.Error.ValidationError) {
    const errors = Object.values(err.errors).map((e) => ({
      status: 422,
      title: e.message,
    }));
    return res.status(422).json({ errors });
  }

  if (err instanceof mongoose.Error.CastError) {
    return res
      .status(400)
      .json({ errors: [{ status: 400, title: `Invalid ${err.path}` }] });
  }

  if (err.code === 11000) {
    return res
      .status(409)
      .json({ errors: [{ status: 409, title: `Already exists` }] });
  }

  next(err);
};

module.exports.errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return;
  }
  const status = err.status || 500;
  res
    .status(status)
    .json({ errors: [{ status, title: err.message || "Server Error" }] });
};

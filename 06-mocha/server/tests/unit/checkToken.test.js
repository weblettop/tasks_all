// Юніт-тест: checkToken без сервера і без бази — лише функція і підроблені req / next
const { expect } = require("chai");
const jwt = require("jsonwebtoken");
const checkToken = require("../../middleware/checkToken");
const { JWT_SECRET } = require("../../constants");

describe("checkToken", () => {
  it("валідний токен → req.tokenData = payload, next() без помилки", () => {
    const token = jwt.sign({ userId: "123", name: "Ann", role: "user" }, JWT_SECRET);
    const req = { headers: { authorization: token } };
    let error = "not called";

    checkToken(req, {}, (err) => {
      error = err;
    });

    expect(error).to.equal(undefined);
    expect(req.tokenData).to.include({ userId: "123", name: "Ann", role: "user" });
  });

  it("немає токена → next(помилка 401 'Need token')", () => {
    const req = { headers: {} };
    let error;

    checkToken(req, {}, (err) => {
      error = err;
    });

    expect(error.status).to.equal(401);
    expect(error.message).to.equal("Need token");
    expect(req).to.not.have.property("tokenData");
  });

  it("токен підписаний іншим секретом → 401", () => {
    const token = jwt.sign({ userId: "123" }, "wrong-secret");
    const req = { headers: { authorization: token } };
    let error;

    checkToken(req, {}, (err) => {
      error = err;
    });

    expect(error.status).to.equal(401);
  });

  it("прострочений токен → 401", () => {
    const token = jwt.sign({ userId: "123" }, JWT_SECRET, { expiresIn: -1 });
    const req = { headers: { authorization: token } };
    let error;

    checkToken(req, {}, (err) => {
      error = err;
    });

    expect(error.status).to.equal(401);
  });
});

// Тести ендпойнтів: supertest шле справжні HTTP-запити в app (без app.listen)
const { expect } = require("chai");
const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../../app");

// окрема база для тестів: після тестів її видаляємо
const TEST_DB_URL =
  process.env.TEST_DB_URL ?? "mongodb://localhost:27019/chat_test";

describe("Auth API", () => {
  const user = { name: "Ann", email: "ann@mail.com", password: "secret1" };
  let token;

  before(async () => {
    await mongoose.connect(TEST_DB_URL);
    await mongoose.connection.dropDatabase();
    await mongoose.model("User").syncIndexes(); // unique на email — після drop
  });

  after(async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  });

  describe("POST /api/auth/registration", () => {
    it("201 → { user, token }, пароля у відповіді немає", async () => {
      const res = await request(app)
        .post("/api/auth/registration")
        .send(user)
        .expect(201);

      expect(res.body).to.have.keys("user", "token");
      expect(res.body.user).to.include({ name: "Ann", email: "ann@mail.com", role: "user" });
      expect(res.body.user).to.not.have.property("password");
      expect(res.body.token.split(".")).to.have.lengthOf(3); // header.payload.signature
    });

    it("409 — той самий email", async () => {
      await request(app).post("/api/auth/registration").send(user).expect(409);
    });

    it("422 — пароль коротший за 6 символів", async () => {
      const res = await request(app)
        .post("/api/auth/registration")
        .send({ name: "Bob", email: "bob@mail.com", password: "123" })
        .expect(422);

      expect(res.body.errors).to.be.an("array").that.is.not.empty;
    });
  });

  describe("POST /api/auth/login", () => {
    it("200 → { user, token }", async () => {
      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: user.email, password: user.password })
        .expect(200);

      expect(res.body).to.have.property("token").that.is.a("string");
      token = res.body.token; // знадобиться нижче
    });

    it("401 — невірний пароль", async () => {
      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: user.email, password: "wrong-password" })
        .expect(401);

      expect(res.body.errors[0].title).to.equal("Invalid email or password");
    });

    it("400 — без пароля", async () => {
      await request(app)
        .post("/api/auth/login")
        .send({ email: user.email })
        .expect(400);
    });
  });

  describe("захищені маршрути", () => {
    it("GET /api/auth/me з токеном → 200, той самий користувач", async () => {
      const res = await request(app)
        .get("/api/auth/me")
        .set("Authorization", token)
        .expect(200);

      expect(res.body.email).to.equal(user.email);
    });

    it("GET /api/auth/me без токена → 401", async () => {
      await request(app).get("/api/auth/me").expect(401);
    });

    it("GET /api/auth/me із зіпсованим токеном → 401", async () => {
      await request(app)
        .get("/api/auth/me")
        .set("Authorization", token + "x")
        .expect(401);
    });

    it("GET /api/messages з токеном → 200, масив", async () => {
      const res = await request(app)
        .get("/api/messages")
        .set("Authorization", token)
        .expect(200);

      expect(res.body).to.be.an("array");
    });

    it("GET /api/messages без токена → 401", async () => {
      await request(app).get("/api/messages").expect(401);
    });
  });
});

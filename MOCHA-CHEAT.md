# Mocha, Chai, Supertest — шпаргалка за ситуаціями

Ситуації з `06-mocha` (копія `04-token_JWT` + тести сервера). Кожен блок: **що бачиш → чому → що робити**.

```bash
cd /media/data419/2025/0/000finally/files_finally/tasks_all/06-mocha
./start-dev.sh                    # потрібна база mongo-dev (localhost:27019)
cd server && npm test             # → 15 passing
```

## Зміст

0. [Схема: що де лежить](#0-схема-що-де-лежить)
1. [Як запускати](#1-як-запускати)
2. [Хто що робить: Mocha / Chai / Supertest](#2-хто-що-робить-mocha--chai--supertest)
3. [`MongooseServerSelectionError: connect ECONNREFUSED`](#3-mongooseserverselectionerror-connect-econnrefused)
4. [`Timeout of 2000ms exceeded`](#4-timeout-of-2000ms-exceeded)
5. [`Error: No test files found`](#5-error-no-test-files-found)
6. [`Cannot find module 'chai'` у контейнері](#6-cannot-find-module-chai-у-контейнері)
7. [Тест на 409 дає 201](#7-тест-на-409-дає-201)
8. [Тести пройшли, а термінал «висить»](#8-тести-пройшли-а-термінал-висить)
9. [`expected 401, got 200` — як читати падіння](#9-expected-401-got-200--як-читати-падіння)
10. [Тести зіпсували dev-базу](#10-тести-зіпсували-dev-базу)
11. [`EADDRINUSE` під час тестів](#11-eaddrinuse-під-час-тестів)
12. [Запустити один тест](#12-запустити-один-тест)
13. [Шаблони: юніт і API](#13-шаблони-юніт-і-api)
14. [Команди для перевірки](#14-команди-для-перевірки)
15. [Питання співбесіди](#15-питання-співбесіди)
16. [Перевірка знань: задачі](#16-перевірка-знань-задачі)

---

## 0. Схема: що де лежить

```
06-mocha/server/
├── .mocharc.json                 ← { "spec": "tests/**/*.test.js", "timeout": 10000 }
├── package.json                  ← "test": "mocha"; devDependencies: mocha, chai, supertest
└── tests/
    ├── unit/checkToken.test.js   ← 4 тести: функція checkToken без сервера і бази
    └── api/auth.test.js          ← 11 тестів: справжні HTTP-запити в app, база chat_test
```

| База        | Для чого   | Звідки URL                                                    |
| ----------- | ---------- | ------------------------------------------------------------- |
| `chat`      | dev, чат   | `DB_URL`                                                      |
| `chat_test` | лише тести | `TEST_DB_URL` у compose, інакше `mongodb://localhost:27019/chat_test` |

---

## 1. Як запускати

```bash
# з ПК (потрібен npm i у 06-mocha/server і запущений mongo-dev)
cd 06-mocha/server
npm test

# у контейнері (нічого ставити на ПК не треба)
cd 06-mocha
docker compose -f docker-compose-dev.yaml exec server-dev npm test
```

Обидва способи дають однаковий результат: `15 passing`.

---

## 2. Хто що робить: Mocha / Chai / Supertest

| Бібліотека  | Роль                                           | У коді                                      |
| ----------- | ---------------------------------------------- | ------------------------------------------- |
| Mocha       | знаходить і запускає тести, друкує ✔ / ✗       | `describe`, `it`, `before`, `after`         |
| Chai        | перевірки («очікую, що...»)                     | `expect(x).to.equal(...)`, `.to.have.keys(...)` |
| Supertest   | шле HTTP-запит в `app` **без** `app.listen`    | `request(app).post(...).send(...).expect(201)` |

Тому тести беруть `app.js`, а не `index.js`: `index.js` слухає порт і підключає сокети, а тестам це не потрібно.

---

## 3. `MongooseServerSelectionError: connect ECONNREFUSED`

**Що бачиш**

```
MongooseServerSelectionError: connect ECONNREFUSED 127.0.0.1:27019
```

**Чому.** API-тести підключаються до бази, а `mongo-dev` не запущена. Юніт-тести (`tests/unit`) бази не потребують і пройдуть.

**Що робити**

```bash
cd 06-mocha && ./start-dev.sh
docker compose -f docker-compose-dev.yaml ps     # mongo-dev Up, порт 27019
```

Порт `27019` — бо тести з ПК ходять у контейнер `mongo-dev`. Не плутай з `27018` (`mongo-learn` тем 1–2).

---

## 4. `Timeout of 2000ms exceeded`

**Чому.** За замовчуванням Mocha дає тесту 2 с. Перше підключення до бази може не встигнути.

**Що робити.** У `.mocharc.json`:

```json
{ "spec": "tests/**/*.test.js", "timeout": 10000 }
```

Таймаут є, а помилка лишилась — база не відповідає (блок 3) або в тесті забули `await` / `return` у асинхронному коді.

---

## 5. `Error: No test files found`

**Чому.** Mocha шукає файли за `spec` з `.mocharc.json`: `tests/**/*.test.js`.

| Причина                                 | Що робити                         |
| --------------------------------------- | --------------------------------- |
| файл названо `auth.spec.js` / `auth.js` | перейменувати на `auth.test.js`   |
| файл лежить поза `tests/`               | перенести в `tests/unit` або `tests/api` |
| `npm test` запущено не з `server/`      | `cd 06-mocha/server`              |

---

## 6. `Cannot find module 'chai'` у контейнері

**Чому.** Пакети додали в `package.json`, а `node_modules` у контейнері — старий анонімний том.

```bash
docker compose -f docker-compose-dev.yaml up --build -d -V
```

Детальніше — [DOCKER-CHEAT.md, блок 6](DOCKER-CHEAT.md#6-додав-npm-пакет--cannot-find-module).

---

## 7. Тест на 409 дає 201

**Чому.** `before` видаляє тестову базу (`dropDatabase`) разом з індексом `unique` на email. Без індексу дубль проходить.

**Що робити** — після видалення відновити індекси:

```js
before(async () => {
  await mongoose.connect(TEST_DB_URL);
  await mongoose.connection.dropDatabase();
  await mongoose.model("User").syncIndexes();   // ← unique на email
});
```

---

## 8. Тести пройшли, а термінал «висить»

**Чому.** Відкрите підключення до бази не дає Node завершитись.

**Що робити**

```js
after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();     // ← без цього процес не закінчиться
});
```

---

## 9. `expected 401, got 200` — як читати падіння

```
  14 passing
  1 failing

  1) Auth API
       захищені маршрути
         GET /api/messages без токена → 401:
     Error: expected 401 "Unauthorized", got 200 "OK"
      at ... tests/api/auth.test.js:112
```

| Рядок                       | Що означає                                          |
| --------------------------- | --------------------------------------------------- |
| `1) Auth API → ...`         | шлях: `describe` → `describe` → `it`                |
| `expected 401, got 200`     | тест чекав 401, сервер віддав 200                   |
| `auth.test.js:112`          | рядок тесту                                         |

Спершу вирішуй: зламаний **код** чи **тест**. Тут — код: з `routes/index.js` зник `checkToken` перед `messageRouter`.

Chai пише так само: `AssertionError: expected 'Bob' to equal 'Ann'` — зліва що прийшло, справа що чекали.

---

## 10. Тести зіпсували dev-базу

**Чому.** Тести підключились до `chat` замість `chat_test` і на `dropDatabase()` стерли чат.

**Що робити.** У тестах — **лише** `TEST_DB_URL`, ніколи `DB_URL`:

```js
const TEST_DB_URL =
  process.env.TEST_DB_URL ?? "mongodb://localhost:27019/chat_test";
```

Перевір compose: `TEST_DB_URL: mongodb://mongo-dev:27017/chat_test`.

---

## 11. `EADDRINUSE` під час тестів

**Чому.** Тест імпортує `index.js`, а той робить `listen(5000)` — порт уже зайнятий сервером у контейнері.

**Що робити.** У тестах — `require("../../app")`. Supertest сам підніме тимчасовий сервер на випадковому порту.

---

## 12. Запустити один тест

```bash
npx mocha tests/unit                 # лише юніт-тести (база не потрібна)
npx mocha --grep "login"             # лише тести, у назві яких є "login"
npx mocha --watch                    # перезапускати після кожного збереження
```

У коді: `it.only(...)` — запуститься лише цей; `it.skip(...)` — пропустити. **Не комітити** `.only`: інші тести мовчки перестануть запускатися.

---

## 13. Шаблони: юніт і API

**Юніт** — функція без сервера, підроблені `req` і `next`:

```js
const { expect } = require("chai");
const checkToken = require("../../middleware/checkToken");

it("немає токена → 401", () => {
  let error;
  checkToken({ headers: {} }, {}, (err) => { error = err; });
  expect(error.status).to.equal(401);
});
```

**API** — справжній запит в `app`:

```js
const request = require("supertest");
const app = require("../../app");

it("GET /api/auth/me без токена → 401", async () => {
  await request(app).get("/api/auth/me").expect(401);
});

it("GET /api/auth/me з токеном → 200", async () => {
  const res = await request(app)
    .get("/api/auth/me")
    .set("Authorization", token)       // без "Bearer"
    .expect(200);
  expect(res.body.email).to.equal("ann@mail.com");
});
```

---

## 14. Команди для перевірки

| Команда                                                               | Що показує                       |
| --------------------------------------------------------------------- | -------------------------------- |
| `npm test`                                                            | усі тести з ПК                   |
| `docker compose -f docker-compose-dev.yaml exec server-dev npm test`  | усі тести в контейнері           |
| `npx mocha tests/unit`                                                | лише юніт                        |
| `npx mocha --grep "409"`                                              | тести з «409» у назві            |
| `docker compose -f docker-compose-dev.yaml exec server-dev printenv TEST_DB_URL` | куди підуть тести в контейнері |
| `docker compose -f docker-compose-dev.yaml exec mongo-dev mongosh --quiet --eval 'show dbs'` | `chat_test` після тестів зникає |

---

## 15. Питання співбесіди

Загальні питання про тестування, без прив'язки до проєкту. Відповідай коротко: **що це → для чого → приклад**.

**1. Навіщо писати тести?**

Щоб перевіряти код автоматично, а не руками. Змінив щось, запустив `npm test` — і за секунди знаєш, чи не зламалось те, що працювало (регресія). Ще тести документують, як має поводитись код, і дають сміливість рефакторити.

**2. Які бувають види тестів?**

| Вид             | Що перевіряє                                      | Приклад                                 |
| --------------- | ------------------------------------------------- | --------------------------------------- |
| unit            | одну функцію ізольовано, без бази й мережі        | `sum(2, 3) === 5`, middleware з фейковим `req` |
| integration     | кілька частин разом                                | ендпойнт + база через Supertest         |
| e2e             | увесь застосунок очима користувача                | браузер клікає форму (Playwright, Cypress) |

Піраміда тестів: unit-тестів багато (швидкі й дешеві), e2e мало (повільні й крихкі).

**3. Що роблять Mocha, Chai і Supertest?**

**Mocha** — test runner: знаходить файли, запускає тести, друкує ✔ / ✗. **Chai** — бібліотека перевірок (assertions). **Supertest** — шле HTTP-запити в Express-додаток. Jest робить усе це одним пакетом: runner, `expect` і моки.

**4. Що таке `describe` і `it`?**

`describe` групує тести (можна вкладати), `it` — один тест. Разом вони читаються як речення:

```js
describe("sum", () => {
  it("додає два числа", () => {
    expect(sum(2, 3)).to.equal(5);
  });
});
```

**5. Які є хуки?**

| Хук          | Коли                               | Приклад                        |
| ------------ | ---------------------------------- | ------------------------------ |
| `before`     | один раз перед усіма тестами блоку | підключитися до тестової бази  |
| `after`      | один раз після всіх                | видалити базу, відключитися    |
| `beforeEach` | перед кожним тестом                | очистити колекцію              |
| `afterEach`  | після кожного                      | скинути моки                   |

**6. Як тестувати асинхронний код?**

Найпростіше — `async` функція з `await`. Mocha чекатиме проміс. Інші способи: повернути проміс через `return` або старий варіант з `done`.

```js
it("повертає користувача", async () => {
  const user = await getUser(1);
  expect(user.name).to.equal("Ann");
});
```

Забудеш `await` або `return` — тест завершиться раніше, ніж відбудеться перевірка, і пройде, навіть якщо код зламаний.

**7. Які стилі є в Chai?**

`expect(x).to.equal(1)` — найпоширеніший. `x.should.equal(1)` — змінює прототипи. `assert.equal(x, 1)` — класичний, як у Node. Усі три перевіряють те саме, різниця лише в синтаксисі.

**8. Чим `equal` відрізняється від `deep.equal` (`eql`)?**

`equal` порівнює через `===`: для об'єктів і масивів це перевірка, чи це **той самий** об'єкт. `deep.equal` порівнює **вміст**.

```js
expect({ a: 1 }).to.equal({ a: 1 });        // ✗ різні об'єкти
expect({ a: 1 }).to.deep.equal({ a: 1 });   // ✔
```

**9. Як Supertest тестує сервер без `listen`?**

`request(app)` сам піднімає Express-додаток на тимчасовому випадковому порту, робить запит і закриває сервер. Тому для тестів експортують `app` окремо від `index.js`, де викликається `listen`.

```js
await request(app).post("/api/users").send({ name: "Ann" }).expect(201);
```

**10. Навіщо окрема тестова база?**

Тести створюють і видаляють дані, часто роблять `dropDatabase()`. На робочій базі це знищило б дані. Ще тестам потрібен передбачуваний стан: перед кожним запуском база порожня.

**11. Що таке mock, stub і spy?**

| Що    | Що робить                                                    |
| ----- | ------------------------------------------------------------ |
| spy   | стежить за функцією: чи викликали, скільки разів, з чим      |
| stub  | замінює функцію і повертає заготовлений результат            |
| mock  | stub + очікування: «має бути викликана рівно раз з X»        |

Ізолюють код від зовнішнього: бази, мережі, часу. У Mocha для цього беруть **Sinon**, у Jest — `jest.fn()`.

**12. Що роблять `.only` і `.skip`?**

`it.only` запускає лише цей тест або блок, `it.skip` пропускає. Корисно під час налагодження, але `.only` не можна комітити: решта тестів мовчки перестануть запускатися.

**13. Що таке `timeout` у Mocha?**

Скільки тест може тривати; за замовчуванням 2000 мс. Для повільних операцій (підключення до бази) його збільшують у `.mocharc` (`"timeout": 10000`) або в тесті: `this.timeout(10000)` (лише у `function`, не в стрілці).

**14. Що таке AAA?**

Arrange — Act — Assert: підготувати дані, виконати дію, перевірити результат. Кожен тест перевіряє одну поведінку.

```js
it("логін з невірним паролем → 401", async () => {
  await User.create({ email: "a@a.com", password: "secret1" });          // Arrange
  const res = await request(app).post("/login").send({ email: "a@a.com", password: "x" }); // Act
  expect(res.status).to.equal(401);                                      // Assert
});
```

**15. Що таке code coverage?**

Скільки відсотків рядків, гілок і функцій виконалося під час тестів. Для Mocha рахують через `c8` або `nyc`: `npx c8 mocha`. Високий coverage не гарантує правильність, але низький показує, що код зовсім не перевірений.

**16. Що таке TDD?**

Test-Driven Development: спершу пишеш тест, який падає (red), потім мінімальний код, щоб він пройшов (green), потім покращуєш код, не ламаючи тест (refactor).

**17. Чому тести мають бути незалежними?**

Тест не повинен покладатися на результат іншого тесту чи на порядок запуску. Інакше `.only` або інший порядок зламають тести, які нібито працюють. Стан готують у `beforeEach` або в самому тесті.

**18. Як перевірити, що функція кидає помилку?**

Синхронна — передати **функцію**, а не результат виклику:

```js
expect(() => parse("bad")).to.throw("Invalid");
```

Асинхронна — `try/catch` у тесті або плагін `chai-as-promised`:

```js
await expect(fetchUser(-1)).to.be.rejectedWith("Not found");   // chai-as-promised
```

**19. Як unit-тестувати Express middleware?**

Викликати його як звичайну функцію з фейковими `req`, `res` і `next`, а потім перевірити, що змінилося і з чим викликали `next`.

```js
const req = { headers: {} };
let error;
auth(req, {}, (err) => { error = err; });
expect(error.status).to.equal(401);
```

**20. Як тести запускають у CI?**

На кожен push або pull request сервер CI (GitHub Actions, GitLab CI) ставить залежності, піднімає базу (service-контейнер) і виконує `npm test`. Червоні тести блокують злиття.

---

## 16. Перевірка знань: задачі

Спершу дай відповідь сам, потім розгорни.

**1. Тест проходить, хоча `getUser` зламаний. Чому?**

```js
it("повертає Ann", () => {
  getUser(1).then((u) => expect(u.name).to.equal("Ann"));
});
```

<details><summary>Відповідь</summary>

Немає `return` або `await`. Mocha не чекає проміс, тест завершується одразу і зараховується як пройдений, а перевірка спрацьовує вже пізніше. Правильно так: `return getUser(1).then(...)`, або `async` і `await`.

</details>

**2. Що виведе Mocha?**

```js
expect([1, 2]).to.equal([1, 2]);
```

<details><summary>Відповідь</summary>

Тест упаде з `AssertionError: expected [ 1, 2 ] to equal [ 1, 2 ]`. `equal` порівнює посилання. Для масивів і об'єктів потрібно `deep.equal` або `eql`.

</details>

**3. Знайди помилку.**

```js
expect(parse("bad")).to.throw();
```

<details><summary>Відповідь</summary>

`parse("bad")` виконується ще до `expect` і кидає помилку, тож тест падає з цією помилкою. У `expect` треба передати функцію: `expect(() => parse("bad")).to.throw()`.

</details>

**4. Тести проходять поодинці, а разом падають. Яка найімовірніша причина?**

<details><summary>Відповідь</summary>

Тести залежать один від одного через спільний стан: дані в базі, змінну, мок. Наприклад, перший створює користувача, і другий, який теж його створює, отримує 409. Треба очищати стан у `beforeEach` або робити унікальні дані в кожному тесті.

</details>

**5. Що буде?**

```js
describe("API", () => {
  it.only("створює користувача", ...);
  it("видаляє користувача", ...);
  it("оновлює користувача", ...);
});
```

<details><summary>Відповідь</summary>

Запуститься лише «створює користувача». Інші два не виконаються і не потраплять у звіт як пропущені. Якщо таке закомітити, CI буде зеленим, хоча решта тестів не перевіряється.

</details>

**6. Порядок виводу?**

```js
describe("A", () => {
  before(() => console.log("before"));
  beforeEach(() => console.log("beforeEach"));
  afterEach(() => console.log("afterEach"));
  after(() => console.log("after"));
  it("1", () => console.log("test 1"));
  it("2", () => console.log("test 2"));
});
```

<details><summary>Відповідь</summary>

```
before
beforeEach
test 1
afterEach
beforeEach
test 2
afterEach
after
```

</details>

**7. Напиши unit-тест для `isAdult(age)`, яка повертає `age >= 18`.**

<details><summary>Відповідь</summary>

```js
const { expect } = require("chai");
const isAdult = require("../isAdult");

describe("isAdult", () => {
  it("18 → true", () => expect(isAdult(18)).to.equal(true));
  it("17 → false", () => expect(isAdult(17)).to.equal(false));
});
```

Перевіряють межу (17 і 18), бо помилки найчастіше саме на межах (`>` замість `>=`).

</details>

**8. Напиши API-тест: `POST /api/users` з валідними даними → 201, у відповіді є `_id` і немає `password`.**

<details><summary>Відповідь</summary>

```js
const request = require("supertest");
const { expect } = require("chai");
const app = require("../app");

it("POST /api/users → 201", async () => {
  const res = await request(app)
    .post("/api/users")
    .send({ name: "Ann", email: "ann@mail.com", password: "secret1" })
    .expect(201);

  expect(res.body).to.have.property("_id");
  expect(res.body).to.not.have.property("password");
});
```

</details>

**9. Напиши `before` і `after` для тестів з базою: чиста база на старті, прибрати все в кінці, процес має завершитись.**

<details><summary>Відповідь</summary>

```js
before(async () => {
  await mongoose.connect(process.env.TEST_DB_URL);
  await mongoose.connection.dropDatabase();
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();   // без цього Mocha «висить»
});
```

</details>

**10. Як протестувати захищений маршрут: без токена → 401, з токеном → 200?**

<details><summary>Відповідь</summary>

```js
let token;

before(async () => {
  const res = await request(app)
    .post("/api/auth/login")
    .send({ email: "ann@mail.com", password: "secret1" });
  token = res.body.token;
});

it("без токена → 401", () => request(app).get("/api/me").expect(401));

it("з токеном → 200", () =>
  request(app).get("/api/me").set("Authorization", `Bearer ${token}`).expect(200));
```

Тут повертається проміс без `await`: `return` у стрілці без фігурних дужок теж змушує Mocha чекати.

</details>

---

## Оновлення

| Дата       | Що додано                              |
| ---------- | -------------------------------------- |
| 2026-11-30 | Перша версія: 14 блоків за `06-mocha`  |
| 2026-11-30 | Блок 15: 20 питань співбесіди; блок 16: 10 задач для перевірки |

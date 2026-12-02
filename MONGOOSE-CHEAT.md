# Mongoose — шпаргалка за ситуаціями

Ситуації з `01-mongoose`. Кожен блок: **що бачиш → чому → що робити**.
Сервер запускається з папки теми, база — з `tasks_all`:

```bash
cd /media/data419/2025/0/000finally/files_finally/tasks_all
docker compose up -d          # база mongo-learn (localhost:27018)
cd 01-mongoose
npm run dev                   # → MongoDB connected → Server on port 3000
```

## Зміст

0. [Схема: що де лежить](#0-схема-що-де-лежить)
1. [Щоденний цикл](#1-щоденний-цикл)
2. [`ECONNREFUSED 127.0.0.1:27018`](#2-econnrefused-12700127018)
3. [Який статус яка помилка дає](#3-який-статус-яка-помилка-дає)
4. [`422` — не пройшла валідація](#4-422--не-пройшла-валідація)
5. [`400 Invalid _id`](#5-400-invalid-_id)
6. [`409 Already exists` — або дубль проходить](#6-409-already-exists--або-дубль-проходить)
7. [`404` замість даних](#7-404-замість-даних)
8. [Update повертає старий документ / ігнорує валідацію](#8-update-повертає-старий-документ--ігнорує-валідацію)
9. [Warning: `new` option is deprecated](#9-warning-new-option-is-deprecated)
10. [`author` — це лише id, а потрібен користувач](#10-author--це-лише-id-а-потрібен-користувач)
11. [`X is not a function` / `Cannot read properties of undefined`](#11-x-is-not-a-function--cannot-read-properties-of-undefined)
12. [Фільтр за ціною не працює](#12-фільтр-за-ціною-не-працює)
13. [Видалив користувача — пости лишились](#13-видалив-користувача--пости-лишились)
14. [Подивитись базу](#14-подивитись-базу)
15. [Команди для перевірки](#15-команди-для-перевірки)
16. [Питання співбесіди](#16-питання-співбесіди)
17. [Перевірка знань: задачі](#17-перевірка-знань-задачі)

---

## 0. Схема: що де лежить

```
01-mongoose/
├── index.js              ← mongoose.connect(DB_URL) → app.listen(3000)
├── app.js                ← express.json(), /api, обробники помилок
├── models/               ← схеми: User, Post, Product, Order; index.js їх збирає
├── controllers/          ← логіка: create, getAll, getById, update, remove
├── routes/               ← URL → контролер; index.js: /users /posts /products /orders
├── middleware/errorHandlers.js  ← помилки Mongoose → 400 / 409 / 422
└── tests/httpRequests/   ← users.http, posts.http (REST Client у VS Code)
```

Шлях запиту: `routes` → `controllers` → `models` → MongoDB. Якщо щось кидає помилку, вона йде через `next(err)` у `mongooseErrorHandler`, а звідти в `errorHandler`.

---

## 1. Щоденний цикл

```bash
docker compose ps                 # з tasks_all: mongo-learn Up?
cd 01-mongoose && npm run dev     # nodemon сам перезапускає після збереження файлу
```

Перевірка запитами: відкрий `tests/httpRequests/users.http` → над запитом **Send Request**.

```bash
npm run format                    # prettier --write . — вирівняти код
```

---

## 2. `ECONNREFUSED 127.0.0.1:27018`

**Що бачиш**

```
Unable to start: MongooseServerSelectionError: connect ECONNREFUSED 127.0.0.1:27018
```

**Чому.** Контейнер з базою не запущений.

**Що робити**

```bash
cd /media/data419/2025/0/000finally/files_finally/tasks_all
docker compose up -d
docker compose ps                 # → mongo-learn  Up  0.0.0.0:27018->27017/tcp
```

Якщо `up` пише `Conflict. The container name "/mongo-learn" is already in use` — дивись [DOCKER-CHEAT.md, блок 17](DOCKER-CHEAT.md#17-mongo-learn-для-тем-1-і-2-конфлікт-імені).

---

## 3. Який статус яка помилка дає

| Ситуація                          | Хто ловить                               | Статус |
| --------------------------------- | ---------------------------------------- | ------ |
| `ValidationError` (`required`, `enum`, `minLength`) | `mongooseErrorHandler`     | 422    |
| `CastError` (`/users/123` — не ObjectId) | `mongooseErrorHandler`            | 400    |
| `err.code === 11000` (дубль `unique`) | `mongooseErrorHandler`               | 409    |
| `findById` повернув `null`        | контролер: `next(createError(404, ...))` | 404    |
| усе інше                          | `errorHandler`: `err.status \|\| 500`    | 500    |

Відповідь завжди однакової форми:

```json
{ "errors": [{ "status": 422, "title": "Path `name` is required." }] }
```

---

## 4. `422` — не пройшла валідація

**Що бачиш:** `422` і `title` на зразок ``Path `email` is required.`` або `` `admin` is not a valid enum value for path `role` ``.

**Чому.** Дані не відповідають схемі в `models/*.js`.

**Що робити.** Порівняй тіло запиту зі схемою: назви полів, `enum`, довжину. Головне — `Content-Type`:

```http
POST http://localhost:3000/api/users
Content-Type: application/json

{ "name": "Ann", "email": "ann@mail.com" }
```

Без `Content-Type: application/json` `express.json()` не розбере тіло, `req.body` порожній — і всі поля «required».

---

## 5. `400 Invalid _id`

**Що бачиш:** `GET /api/users/123` → `400 Invalid _id`.

**Чому.** `_id` у MongoDB — 24 hex-символи. `123` не перетворюється на ObjectId → `CastError`.

**Що робити.** Брати справжній id з відповіді `create` або `getAll`. У `.http` файлі — через змінну:

```http
# @name createUser
POST http://localhost:3000/api/users
...

GET http://localhost:3000/api/users/{{createUser.response.body._id}}
```

---

## 6. `409 Already exists` — або дубль проходить

**Що бачиш:** другий `POST` з тим самим email → `409`. Це правильно.

**Інша ситуація:** дубль **проходить** з `201`.

**Чому.** `unique: true` — не валідатор, а **індекс** у базі. Якщо колекцію створено раніше без нього (або індекс видалили), Mongo дублі не блокує.

**Що робити**

```bash
docker exec -it mongo-learn mongosh learn
```

```js
db.users.getIndexes()              // має бути { email: 1 }, unique: true
db.users.deleteMany({})            // прибрати дублі (дані зникнуть)
```

Перезапусти сервер: Mongoose створить індекс сам.

---

## 7. `404` замість даних

| Що бачиш                                 | Чому                                              |
| ---------------------------------------- | ------------------------------------------------- |
| `404 User not found` / `Not found product` | такого id немає в базі — контролер віддав 404   |
| HTML `Cannot GET /api/orders/...`        | маршрут не підключений: немає рядка в `routes/index.js` або методу в роутері |
| `Cannot GET /users`                      | забув префікс `/api`: `app.use('/api', router)`   |

Перевір ланцюжок для нової сутності: `models/index.js` експортує модель → `controllers/index.js` експортує контролер → `routes/index.js` має `router.use('/orders', orderRouter)`.

---

## 8. Update повертає старий документ / ігнорує валідацію

**Що бачиш:** `PATCH` віддав 200, але в відповіді старе ім'я. Або вдалось записати `role: "admin"` (у схемі лише `customer`, `creator`).

**Чому.** У `findByIdAndUpdate` за замовчуванням повертається документ **до** оновлення і валідація **не** запускається.

**Що робити**

```js
const user = await User.findByIdAndUpdate(req.params.id, req.body, {
  new: true,           // повернути оновлений
  runValidators: true, // перевірити enum, minLength
});
```

---

## 9. Warning: `new` option is deprecated

**Що бачиш** у консолі сервера після `PATCH`:

```
(node:30255) [MONGOOSE] Warning: mongoose: the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
```

**Чому.** У Mongoose 9 опцію перейменували. `new: true` ще працює — це попередження, не помилка.

**Що робити.** У проєкті лишаємо `new: true`, новий варіант записаний поруч коментарем (`controllers/userController.js`, `productController.js`). Щоб прибрати warning — замінити:

```js
returnDocument: 'after',   // замість new: true
runValidators: true,
```

---

## 10. `author` — це лише id, а потрібен користувач

**Що бачиш:** `GET /api/posts` → `"author": "665f..."`.

**Чому.** У пості зберігається лише посилання (`ref: 'User'`). Дані користувача треба підтягнути окремо.

**Що робити**

```js
const posts = await Post.find().populate('author', 'name email');
// → author: { _id, name, email }
```

---

## 11. `X is not a function` / `Cannot read properties of undefined`

Типові причини (усі траплялись у `01-mongoose`):

| Що бачиш                                        | Причина                                                        |
| ----------------------------------------------- | -------------------------------------------------------------- |
| `findByIdAndUpdate is not defined`              | забув модель: `Product.findByIdAndUpdate(...)`                 |
| `Cannot read properties of undefined (reading 'getAll')` | імпорт `const productController = require(...)` замість `const { productController } = ...` |
| `Router.use() requires a middleware function`   | у роутері назва функції з одруківкою (`remode`) → `undefined`  |
| `Cannot find module 'http-error'`               | пакет називається `http-errors`                                |
| `Order is not a constructor` / `undefined`      | модель не додана в `models/index.js`                           |

Підказка: у стеку помилки є файл і рядок — `at .../controllers/productController.js:47`.

---

## 12. Фільтр за ціною не працює

**Що бачиш:** `GET /api/products?minPrice=100` повертає все або падає.

**Чому.** Помилки на зразок `if ((minPrice, maxPrice))` (кома замість `||`) або `filter.price()` замість об'єкта.

**Що робити**

```js
const filter = {};
if (minPrice || maxPrice) {
  filter.price = {};
  if (minPrice) filter.price.$gte = Number(minPrice);
  if (maxPrice) filter.price.$lte = Number(maxPrice);
}
const products = await Product.find(filter);
```

---

## 13. Видалив користувача — пости лишились

**Чому.** MongoDB не видаляє пов'язані документи сама (немає `ON DELETE CASCADE`, як у SQL).

**Що робити** — у `remove` користувача:

```js
const user = await User.findByIdAndDelete(req.params.id);
if (!user) return next(createError(404, 'User not found'));
await Post.deleteMany({ author: user._id });
res.status(204).end();
```

---

## 14. Подивитись базу

```bash
docker exec -it mongo-learn mongosh learn
```

```js
show collections
db.users.find()
db.posts.countDocuments()
db.users.drop()            // видалити колекцію повністю
```

Або Compass / VS Code MongoDB: `mongodb://localhost:27018/learn`.

---

## 15. Команди для перевірки

| Команда                                   | Що показує                               |
| ----------------------------------------- | ---------------------------------------- |
| `docker compose ps` (з `tasks_all`)       | чи запущена `mongo-learn`                |
| `npm run dev`                             | сервер; помилки старту — одразу в терміналі |
| `curl localhost:3000/api/users`           | список без VS Code                       |
| `curl -i -X POST localhost:3000/api/users -H 'Content-Type: application/json' -d '{"name":"Ann","email":"a@a.com"}'` | статус і тіло відповіді |
| `docker exec -it mongo-learn mongosh learn` | база напряму                           |

---

## 16. Питання співбесіди

Загальні питання про MongoDB і Mongoose, без прив'язки до проєкту. Відповідай коротко: **що це → для чого → приклад**.

**1. Що таке Mongoose?**

ODM (Object Data Modeling) для MongoDB у Node.js. MongoDB сама не перевіряє, які поля в документі, а Mongoose додає схеми, валідацію, хуки, зв'язки (`populate`) і зручні методи запитів.

**2. Чим відрізняються Schema, Model і Document?**

| Що         | Що це                                        | Приклад                                 |
| ---------- | -------------------------------------------- | --------------------------------------- |
| Schema     | опис полів, типів і правил                   | `new Schema({ name: String })`          |
| Model      | клас для роботи з колекцією, зібраний зі схеми | `const User = model("User", schema)` → колекція `users` |
| Document   | один запис, екземпляр моделі                 | `const u = new User({ name: "Ann" })`   |

**3. Які є вбудовані валідатори?**

```js
new Schema({
  name: { type: String, required: true, minLength: 2, maxLength: 30, trim: true },
  age: { type: Number, min: 0, max: 120 },
  role: { type: String, enum: ["user", "admin"], default: "user" },
  email: { type: String, match: /^\S+@\S+\.\S+$/, lowercase: true },
});
```

`trim` і `lowercase` нічого не перевіряють, вони перетворюють значення.

**4. Чи є `unique` валідатором?**

Ні. Це **індекс** у MongoDB. Дубль відхиляє сама база з помилкою `E11000` (`err.code === 11000`), а не Mongoose під час валідації. Якщо індекс не створився, дублі пройдуть.

**5. Що дають `timestamps` і `versionKey`?**

`timestamps: true` автоматично додає й оновлює `createdAt` та `updatedAt`. `versionKey` — поле `__v`, лічильник версій документа для оптимістичного блокування масивів. Вимикається через `versionKey: false`.

**6. Що таке `_id`?**

Унікальний ідентифікатор документа типу ObjectId: 12 байтів, рядок з 24 hex-символів. Генерується автоматично. Перші 4 байти — час створення, тому `_id` приблизно впорядковані за часом.

**7. Основні CRUD-методи?**

| Дія    | Методи                                                          |
| ------ | --------------------------------------------------------------- |
| Create | `Model.create(data)`, `new Model(data).save()`                  |
| Read   | `find(filter)`, `findOne(filter)`, `findById(id)`               |
| Update | `updateOne`, `updateMany`, `findByIdAndUpdate(id, data, opts)`  |
| Delete | `deleteOne`, `deleteMany`, `findByIdAndDelete(id)`              |

**8. Навіщо опції `new` / `returnDocument` і `runValidators` в update?**

За замовчуванням `findByIdAndUpdate` повертає документ **до** змін і **не** запускає валідатори схеми. `returnDocument: "after"` (у старих версіях `new: true`) повертає оновлений документ, а `runValidators: true` перевіряє `enum`, `min` тощо.

**9. Що таке `ref` і `populate`?**

`ref` вказує, на яку модель посилається поле з ObjectId. `populate` замінює id на сам документ, додатковим запитом.

```js
author: { type: Schema.Types.ObjectId, ref: "User" }

await Post.find().populate("author", "name email");   // author: { _id, name, email }
```

**10. Вкладати (embed) чи посилатися (reference)?**

**Вкладати**, коли дані читаються разом, їх небагато і вони не потрібні окремо: адреса користувача, пункти замовлення. **Посилатися**, коли дані великі, ростуть без меж, потрібні окремо або спільні для багатьох: автор поста, коментарі.

**11. Що таке middleware (хуки) `pre` і `post`?**

Функції, які викликаються до або після операції. Класичний приклад — хешувати пароль перед збереженням:

```js
userSchema.pre("save", async function () {
  if (this.isModified("password")) this.password = await bcrypt.hash(this.password, 10);
});
```

Тут потрібна саме `function`, а не стрілка, бо `this` — це документ. Хук `save` спрацює на `create()` і `save()`, але **не** на `updateOne`, `findByIdAndUpdate` чи `insertMany`.

**12. Що таке `methods` і `statics`?**

`methods` — методи окремого документа (`user.comparePassword(p)`). `statics` — методи всієї моделі (`User.findByEmail(e)`).

**13. Що таке virtuals?**

Поля, які обчислюються «на льоту» і не зберігаються в базі:

```js
userSchema.virtual("fullName").get(function () {
  return `${this.firstName} ${this.lastName}`;
});
```

**14. Що робить `.lean()`?**

Повертає звичайні JS-об'єкти замість документів Mongoose. Так швидше і менше пам'яті, але немає методів (`save`), virtuals і хуків документа. Підходить для читання на відповідь API.

**15. Як вибрати лише потрібні поля?**

Через `select` (проєкцію): `User.find().select("name email")` або виключити: `.select("-password")`. Поле з `select: false` у схемі не приходить за замовчуванням, і його треба просити явно: `.select("+password")`.

**16. Які є оператори запитів і як зробити пагінацію?**

```js
Product.find({ price: { $gte: 100, $lte: 500 }, category: { $in: ["phones", "laptops"] } });
User.find({ name: { $regex: "an", $options: "i" } });

const page = 2, limit = 10;
Product.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit);
```

**17. Які помилки Mongoose треба обробляти?**

| Помилка                          | Коли                                    | Статус |
| -------------------------------- | --------------------------------------- | ------ |
| `ValidationError`                | дані не пройшли схему                   | 422 / 400 |
| `CastError`                      | значення не того типу, наприклад `_id = "123"` | 400 |
| `MongoServerError`, `code 11000` | дубль `unique`                          | 409    |
| `null` з `findById`              | документа немає (це не помилка, а результат) | 404 |

**18. Навіщо індекси?**

Без індексу MongoDB для пошуку переглядає всі документи колекції (collection scan). Індекс — це відсортована структура для швидкого пошуку за полем. Ціна: місце на диску і повільніші записи.

```js
userSchema.index({ email: 1 }, { unique: true });
```

**19. Що таке aggregation pipeline?**

Ланцюжок етапів обробки даних на боці бази, щось на зразок `GROUP BY` у SQL:

```js
Post.aggregate([
  { $match: { published: true } },
  { $group: { _id: "$author", count: { $sum: 1 } } },
  { $sort: { count: -1 } },
]);
```

**20. MongoDB чи SQL — коли що?**

**MongoDB** — коли структура даних гнучка або часто змінюється, дані природно вкладені (документи), потрібне просте горизонтальне масштабування. **SQL** — коли багато зв'язків між таблицями, складні JOIN-и, сувора схема і транзакції між багатьма сутностями (облік, фінанси).

---

## 17. Перевірка знань: задачі

Спершу дай відповідь сам, потім розгорни.

**1. Що поверне `await User.findById("665f1c2b9d3e4a5b6c7d8e9f")`, якщо такого документа немає?**

<details><summary>Відповідь</summary>

`null`. Помилки не буде: id валідний, просто нічого не знайдено. Відповідати 404 мусиш сам.

</details>

**2. А що буде з `await User.findById("123")`?**

<details><summary>Відповідь</summary>

`CastError: Cast to ObjectId failed for value "123"`. Рядок не перетворюється на ObjectId. Зазвичай цю помилку перетворюють на 400.

</details>

**3. Схема: `role: { enum: ["user", "admin"] }`. Що станеться?**

```js
await User.findByIdAndUpdate(id, { role: "boss" });
```

<details><summary>Відповідь</summary>

Збережеться `"boss"`. Update за замовчуванням не запускає валідатори, тому потрібно `{ runValidators: true }`.

</details>

**4. Що виведе?**

```js
const u = await User.findByIdAndUpdate(id, { name: "New" });
console.log(u.name);   // було "Old"
```

<details><summary>Відповідь</summary>

`"Old"`. Повертається документ до оновлення. Щоб отримати новий — `{ returnDocument: "after" }` (або старе `{ new: true }`).

</details>

**5. Знайди помилку.**

```js
userSchema.pre("save", async () => {
  this.password = await bcrypt.hash(this.password, 10);
});
```

<details><summary>Відповідь</summary>

Дві помилки. Перша: стрілкова функція. У ній `this` не документ, тому треба `async function () {...}`. Друга: немає `if (this.isModified("password"))`, тож при кожному `save()` хеш хешуватиметься повторно, і пароль перестане збігатися.

</details>

**6. Знайди помилку.**

```js
const getUsers = async (req, res) => {
  const users = User.find();
  res.json(users);
};
```

<details><summary>Відповідь</summary>

Немає `await`. `User.find()` повертає Query, а не масив, тому в JSON піде не те, що треба. Ще бракує `try/catch` з `next(err)`.

</details>

**7. Напиши схему товару:** назва обов'язкова, 2–100 символів; ціна ≥ 0; категорія з `phones` або `laptops`; дати створення й оновлення.

<details><summary>Відповідь</summary>

```js
const productSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, minLength: 2, maxLength: 100 },
    price: { type: Number, required: true, min: 0 },
    category: { type: String, enum: ["phones", "laptops"], required: true },
  },
  { timestamps: true },
);
module.exports = model("Product", productSchema);
```

</details>

**8. Напиши ендпойнт:** `GET /products?page=2&limit=5`, найдешевші спочатку.

<details><summary>Відповідь</summary>

```js
const getAll = async (req, res, next) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 10;
    const products = await Product.find()
      .sort({ price: 1 })
      .skip((page - 1) * limit)
      .limit(limit);
    res.json(products);
  } catch (err) {
    next(err);
  }
};
```

</details>

**9. Пости з іменем автора, але без його email і пароля.**

<details><summary>Відповідь</summary>

```js
const posts = await Post.find().populate("author", "name");
```

Другий аргумент `populate` — які поля автора взяти. `_id` приходить завжди.

</details>

**10. Скільки постів у кожного автора? Відсортуй за спаданням.**

<details><summary>Відповідь</summary>

```js
const stats = await Post.aggregate([
  { $group: { _id: "$author", count: { $sum: 1 } } },
  { $sort: { count: -1 } },
]);
// [{ _id: ObjectId("..."), count: 5 }, ...]
```

</details>

---

## Оновлення

| Дата       | Що додано                                  |
| ---------- | ------------------------------------------ |
| 2026-11-30 | Перша версія: 15 блоків за `01-mongoose`   |
| 2026-11-30 | Блок 16: 20 питань співбесіди; блок 17: 10 задач для перевірки |

# Git — шпаргалка за ситуаціями

Ситуації з `tasks_all` і з чату. Кожен блок: **що бачиш → чому → що робити**.
Усі команди — з папки `tasks_all`:

```bash
cd /media/data419/2025/0/000finally/files_finally/tasks_all
```

## Зміст

0. [Схема гілок](#0-схема-гілок)
1. [Щоденний цикл](#1-щоденний-цикл)
2. [Перший push нової гілки: `has no upstream branch`](#2-перший-push-нової-гілки-has-no-upstream-branch)
3. [Одруківка в назві гілки](#3-одруківка-в-назві-гілки)
4. [`a branch named ... already exists`](#4-a-branch-named--already-exists)
5. [Почати тему заново](#5-почати-тему-заново)
6. [Закомітив не в ту гілку](#6-закомітив-не-в-ту-гілку)
7. [`Everything up-to-date`, а на GitHub нічого нового](#7-everything-up-to-date-а-на-github-нічого-нового)
8. [`! [rejected] ... (non-fast-forward)`](#8--rejected--non-fast-forward)
9. [Перейменувати файл: `mv` чи `git mv`](#9-перейменувати-файл-mv-чи-git-mv)
10. [Видалити чи перейменувати папку](#10-видалити-чи-перейменувати-папку)
11. [`D` у `git status` — файл видалено](#11-d-у-git-status--файл-видалено)
12. [`.gitignore` є, а `node_modules` усе одно в коміті](#12-gitignore-є-а-node_modules-усе-одно-в-коміті)
13. [Чернетки й копії папок](#13-чернетки-й-копії-папок)
14. [Злити тему в `dev`](#14-злити-тему-в-dev)
15. [Помилки першого налаштування](#15-помилки-першого-налаштування)
16. [Команди для перевірки](#16-команди-для-перевірки)
17. [Чи зупиняти сервер перед комітом](#17-чи-зупиняти-сервер-перед-комітом)
18. [`(END)` або `:` унизу — як вийти](#18-end-або--унизу--як-вийти)
19. [Видалити гілку](#19-видалити-гілку)

---

## 0. Схема гілок

```
main          ● Init repository (не чіпаємо)
dev           ●──────────────●────────────────●      ← лише закінчені теми
mongoDB        \──●─●─●─●──/                 /
webSocket_io                \──●─●─●─●─●──/
03-docker                                    \──●─●─● ...
```

- нова тема завжди **від `dev`**: `git switch dev` → `git pull` → `git switch -c <тема>`;
- тема закінчена → злити в `dev` (блок 14);
- назви: `mongoDB`, `webSocket_io`, `03-docker`.

---

## 1. Щоденний цикл

```bash
git status                          # де я і що змінено
git add .                           # або конкретно: git add 02-socket/server
git commit -m "Socket: add model"   # знімок на ПК
git push                            # на GitHub
```

| Команда      | Що робить                                  |
| ------------ | ------------------------------------------ |
| `git status` | поточна гілка + що змінено/додано          |
| `git add`    | покласти зміни в «кошик» наступного коміту |
| `git commit` | зберегти знімок **локально**               |
| `git push`   | відправити коміти на GitHub                |

Перед `git add .` глянь `git status`: чи ти на тій гілці і чи немає зайвого (`??` чужих папок).

Підпис коміту: `Тема: що зроблено` — `Socket: add REST history`, `Mongoose: fix error handlers`.

---

## 2. Перший push нової гілки: `has no upstream branch`

**Що бачиш**

```
fatal: The current branch webSocket_io has no upstream branch.
To push the current branch and set the remote as upstream, use
    git push --set-upstream origin webSocket_io
```

**Чому.** Гілка нова, git не знає, з якою гілкою на GitHub її зв'язати.

**Що робити** — лише перший раз:

```bash
git push -u origin webSocket_io     # -u = --set-upstream
```

Далі — просто `git push`. Перевірка: `git branch -vv` → `[origin/webSocket_io]` біля гілки.

---

## 3. Одруківка в назві гілки

**Що бачиш.** `git branch` → `* wenSocket_io` замість `webSocket_io`.

**Що робити**

```bash
git branch -m wenSocket_io webSocket_io   # -m = move (перейменувати) поточну/вказану
git push -u origin webSocket_io
```

Якщо криву назву вже запушили — прибрати її з GitHub:

```bash
git push origin --delete wenSocket_io
```

Якщо `-m` відповідає `already exists` — ім'я зайняте старою гілкою, див. блок 4.

---

## 4. `a branch named ... already exists`

**Що бачиш**

```
fatal: a branch named 'webSocket_io' already exists
```

**Чому.** Гілка з такою назвою вже є (стара спроба теми). Буває при `git switch -c` і при `git branch -m`.

**Що робити** — звільнити ім'я, два варіанти:

```bash
# А. Видалити стару назавжди
git branch -D webSocket_io                 # локально (-D = навіть незлиту)
git push origin --delete webSocket_io      # на GitHub

# Б. Зберегти стару як _old
git branch -m webSocket_io webSocket_io_old
git push origin webSocket_io_old
git push origin --delete webSocket_io
```

Потім — потрібна дія ще раз (`git switch -c webSocket_io` або `git branch -m ... webSocket_io`).

Перевірка: `git branch -a` — стара назва не має бути ні локально, ні в `remotes/origin/...`.

Видалення на GitHub не скасувати. Варіант Б безпечніший.

---

## 5. Почати тему заново

Повний порядок (розділ 2.0 документа):

```bash
# 1. dev чистий
git switch dev
git status                       # → nothing to commit
# 2. звільнити ім'я гілки (блок 4, А або Б)
# 3. чернетки — за межі репозиторію
mv 02-socket-0 ../02-socket-0
# 4. нова гілка від dev
git pull
git switch -c webSocket_io
```

Незакомічені файли (нова `02-socket/`) переходять у нову гілку разом з тобою.

---

## 6. Закомітив не в ту гілку

**Що бачиш.** `git commit` → `[dev 1a2b3c4] Socket: ...` — у дужках `dev`, а мала бути тема.

**Чому.** Забув `git switch` / `switch -c`.

**Що робити** (коміт ще **не** запушений):

```bash
git switch -c webSocket_io      # нова гілка забирає цей коміт із собою
git switch dev
git reset --hard origin/dev     # dev назад до стану GitHub
git switch webSocket_io
```

Якщо гілка теми вже існує:

```bash
git switch webSocket_io
git cherry-pick 1a2b3c4         # скопіювати коміт сюди
git switch dev
git reset --hard origin/dev
```

`reset --hard` стирає незакомічені зміни. Перед ним `git status` має бути чистим.

**Профілактика:** у дужках після `git commit` завжди назва гілки — дивись на неї.

---

## 7. `Everything up-to-date`, а на GitHub нічого нового

**Чому** (одна з двох):

- комітів немає — забув `git commit` (`git status` показує зміни);
- ти на іншій гілці: `git push -u origin webSocket_io`, стоячи на `dev`, пушить **стару локальну** `webSocket_io`, а нові коміти лежать у `dev`.

**Що робити**

```bash
git branch            # де я?
git log --oneline -3  # де мої коміти?
```

Далі — блок 6, якщо коміти в `dev`.

---

## 8. `! [rejected] ... (non-fast-forward)`

**Що бачиш**

```
! [rejected]  webSocket_io -> webSocket_io (non-fast-forward)
```

**Чому.** На GitHub в цій гілці інша історія: стара гілка з тим самим ім'ям або коміти з іншого ПК.

**Що робити**

| Ситуація                                   | Дія                                                   |
| ------------------------------------------ | ----------------------------------------------------- |
| на GitHub стара спроба, вона не потрібна   | блок 4: видалити/перейменувати віддалену, тоді `push` |
| на GitHub нові коміти з іншого ПК — потрібні | `git pull`, потім `git push`                          |

`git push --force` перезаписує GitHub. Тільки коли точно знаєш, що там нічого потрібного.

---

## 9. Перейменувати файл: `mv` чи `git mv`

**Ситуація.** `users.controller.js` → `userController.js`.

```bash
git mv controllers/users.controller.js controllers/userController.js
```

- `git mv` = перейменування + `git add` одразу; у `git status` — `R` (renamed);
- звичайний `mv` або перейменування у VS Code → у статусі `D` старого + `??` нового. Після `git add .` git сам розпізнає `R`.

Після перейменування — виправити всі `require("./users.controller")`. Пошук: `grep -rn "users.controller" --exclude-dir=node_modules .`

У коміті `70da1e2` git сам побачив `socket.io` → `socket.js` як delete + create, бо вміст сильно змінився. Це нормально.

---

## 10. Видалити чи перейменувати папку

**Ситуація.** Папка з одруківкою `02-socket/clkient`.

Спершу `git status`:

| Статус папки            | Видалити                      | Перейменувати                                  |
| ----------------------- | ----------------------------- | ---------------------------------------------- |
| `??` (не відстежується) | `rm -rf 02-socket/clkient`    | `mv 02-socket/clkient 02-socket/client`        |
| уже в коміті            | `git rm -r 02-socket/clkient` | `git mv 02-socket/clkient 02-socket/client`    |

`rm -rf` — без кошика і без питань. Перевір шлях перед Enter.

---

## 11. `D` у `git status` — файл видалено

**Що бачиш**

```
 D 02-socket/index.js
```

**Чому.** Файл видалив руками (або переніс), git це помітив, але в коміт ще не додано.

**Що робити**

```bash
git add 02-socket/index.js          # так, «add» для видаленого файлу
git commit -m "Socket: remove index.js from root"
```

Повернути випадково видалений файл: `git restore 02-socket/index.js`.

Літери статусу: `M` змінено, `A` додано, `D` видалено, `R` перейменовано, `??` git не відстежує.

---

## 12. `.gitignore` є, а `node_modules` усе одно в коміті

**Перевірка правила**

```bash
git check-ignore -v 02-socket/server/node_modules
# .gitignore:1:node_modules/   02-socket/server/node_modules   ← ігнорується
# (порожньо)                                                   ← НЕ ігнорується
```

**Типові причини**

| Причина                              | Виправлення                                |
| ------------------------------------ | ------------------------------------------ |
| одруківка: `node_module/`            | `node_modules/` (з `s`)                    |
| `.gitignore` не в корені `tasks_all` | перенести в корінь — діє на всі підпапки   |
| шаблон `/node_modules/` з `/` на початку | діє лише в корені: прибрати перший `/` |
| файли закомітили **до** правила      | `git rm -r --cached 02-socket/server/node_modules` → commit |

`.gitignore` не впливає на файли, які git уже відстежує. `--cached` прибирає їх із git, але лишає на диску.

---

## 13. Чернетки й копії папок

**Ситуація.** Поруч `02-socket-0/` (стара копія). `git add .` закомітить і її.

```bash
mv 02-socket-0 ../02-socket-0       # за межі репозиторію
```

Або додати в `.gitignore` рядок `02-socket-0/`.

Також не мають потрапляти: `node_modules/`, `.env`, кеш `.vite/`.

---

## 14. Злити тему в `dev`

```bash
# 1. зберегти роботу в темі
git add .
git commit -m "Socket: ..."
git push
git status                          # → nothing to commit, up to date

# 2. оновити dev
git switch dev
git pull

# 3. злити
git merge --no-ff webSocket_io -m "Merge topic Socket.io into dev"
git push
```

| Частина            | Навіщо                                                |
| ------------------ | ----------------------------------------------------- |
| `git switch dev`   | зливаємо **в** поточну гілку                          |
| `--no-ff`          | окремий коміт злиття — на графі видно межу теми       |
| `git push`         | `dev` уже зв'язана з `origin/dev`, `-u` не треба      |

**Помилки**

| Що сталося                                     | Що робити                                               |
| ---------------------------------------------- | ------------------------------------------------------- |
| `merge` виконав, стоячи на темі                | злив `dev` у тему: `git switch dev` і повторити         |
| `Your local changes would be overwritten`      | спершу `git add .` + `git commit` у гілці теми          |
| забув `git push` після merge                   | на GitHub `dev` старий: `git push`                      |
| `CONFLICT (content): Merge conflict in <file>` | відкрити файл, лишити потрібне між `<<<<<<<` / `>>>>>>>`, `git add <file>`, `git commit` |

Перевірка: `git branch --merged dev` → тема в списку.

---

## 15. Помилки першого налаштування

| Повідомлення                              | Що робити                                                              |
| ----------------------------------------- | ---------------------------------------------------------------------- |
| `Reinitialized existing Git repository`   | `.git` уже був: `git log --oneline`, `git remote -v`                   |
| `remote origin already exists`            | `git remote set-url origin https://github.com/weblettop/tasks_all.git` |
| `Authentication failed`                   | пароль не підходить: `gh auth login` або Personal Access Token         |
| `rejected ... fetch first` при першому push | на GitHub є README: `git pull origin main --allow-unrelated-histories --no-edit`, потім `git push` |

---

## 16. Команди для перевірки

| Команда                         | Що показує                                         |
| ------------------------------- | -------------------------------------------------- |
| `git status`                    | гілка, змінені / нові / видалені файли             |
| `git branch`                    | локальні гілки, `*` — поточна                      |
| `git branch -a`                 | + гілки на GitHub (`remotes/origin/...`)           |
| `git branch -vv`                | + останній коміт і зв'язок `[origin/...]`          |
| `git log --oneline -5`          | останні 5 комітів                                  |
| `git log --oneline --graph --all` | граф усіх гілок                                  |
| `git diff`                      | що змінено, але ще не додано                       |
| `git diff --staged`             | що додано і піде в коміт                           |
| `git remote -v`                 | адреса GitHub                                      |
| `git check-ignore -v <шлях>`    | чи ігнорується шлях і яким правилом                |

---

## 17. Чи зупиняти сервер перед комітом

**Ні.** `git add`, `commit`, `push` лише читають файли. Запущені `npm run dev` (nodemon) і Vite їм не заважають.

| Дія                              | Сервер / Vite                 | Що буде                                                                 |
| -------------------------------- | ----------------------------- | ----------------------------------------------------------------------- |
| `add`, `commit`, `push`, `status` | можна не зупиняти            | нічого — файли не змінюються                                            |
| `git switch`, `merge`, `pull`    | краще зупинити (`Ctrl + C`)   | файли змінюються → nodemon/Vite перезапускаються, можуть впасти на півдорозі |
| `git switch` на гілку без `02-socket` | обов'язково зупинити     | папка зникає з диска, процес лишається «висіти» в неіснуючій папці     |

Що **перевірити** перед комітом — не сервер, а `git status`:

- немає `node_modules/`, `.env`, `.vite/` (їх ловить `.gitignore`);
- немає чернеток і кривих папок (`clkient`, `02-socket-0`);
- код **працює**: коміт «server checked» — після перевірки, поки сервер ще запущений.

---

## 18. `(END)` або `:` унизу — як вийти

**Що бачиш.** Після `git log`, `git diff`, `git branch` унизу `(END)` або `:`, термінал не приймає команди.

**Чому.** Довгий вивід git відкриває в переглядачі `less` (pager).

**Що робити**

| Клавіша         | Дія                       |
| --------------- | ------------------------- |
| `q`             | вийти                     |
| `↓` / `↑`, `j` / `k` | рядок униз / вгору   |
| `Space` / `b`   | сторінка вниз / вгору     |
| `/текст` + Enter | пошук, `n` — наступний   |

Без переглядача взагалі:

```bash
git --no-pager log --oneline --graph --all
git log --oneline -10            # коротко: часто вміщається без (END)
git config --global core.pager cat   # вимкнути назавжди (не обов'язково)
```

---

## 19. Видалити гілку

**Що бачиш.** `git branch` → зайва гілка, наприклад `* docker`, і ви саме на ній.

**Чому.** Гілку, на якій стоїте (`*`), git видалити не дасть — спершу перейти на іншу.

**Що робити**

```bash
git branch -a                     # що є: локальні й remotes/origin/...
git switch dev                    # піти з гілки, яку видаляємо
git branch -d docker              # видалити локально (-d = лише злиту)
git push origin --delete docker   # лише якщо є remotes/origin/docker
git branch -a                     # перевірка: docker зникла
```

- `-d` безпечний: якщо в гілці є коміти, яких немає в інших гілках, git відмовить (`not fully merged`). `-D` — видалити примусово, коміти втратяться.
- Незакомічені зміни при `git switch` переходять разом з вами в `dev` і не зникають.
- Видалення на GitHub не скасувати.

---

## Оновлення

| Дата       | Що додано                                                    |
| ---------- | ------------------------------------------------------------ |
| 2026-11-29 | Перша версія: 16 блоків із чату і розділів 0, 1.5, 2.0       |
| 2026-11-29 | Блок 17: чи зупиняти сервер перед комітом                    |
| 2026-11-29 | Блок 18: `(END)` — вихід з pager (`q`)                       |
| 2026-11-29 | Блок 19: видалити гілку (`git branch -d`, `push --delete`)   |

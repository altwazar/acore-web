# AGENTS.md

## Описание проекта

Frontend поверх acore-api (рядом с репозиторием как `../acore-api`, публично —
https://github.com/altwazar/acore-api). Список персонажей: сортировка,
фильтры, поиск по имени, пагинация; состояние целиком живёт в URL.

## Требования

Код в бэкэнде ../acore-api не править. Если чего-то не хватает, то надо
остановиться и уточнить.

Коментарии и коммиты должны быть на английском языке. Изменения должны
комититься в git. plan.md — рабочая заметка, в репозиторий не попадает
(в .gitignore).

Лицензия — GPL-2.0-or-later (`LICENSE`, та же, что у acore-api): фикстуры
`src/test/fixtures/` сняты с GPL-выгрузок AzerothCore и `aowow`, а
`src/shared/api/schema.d.ts` генерируется из контракта, написанного над этими
схемами, — поэтому фронт живёт под одной лицензией со всем стеком. Новые
зависимости с лицензией несовместимой с GPL-2.0 (`Apache-2.0`) не заводим.
Материалы Blizzard (имена и описания предметов, спеллов и талантов, арт) этой
лицензией не лицензируются — свои переводы таких данных поверх ответов API не
пишем, а игровой арт в репозиторий не попадает (`static/` в `.gitignore`).

## Стек

- Vite + React 19 + TypeScript (strict, project references: app + node)
- TanStack Router (file-based routes, search-параметры валидируются zod) и
  TanStack Query
- zod — единая схема и для URL, и для DTO ответов API
- Tailwind CSS v4
- Vitest + Testing Library + MSW (unit/component), Playwright (E2E)
- pnpm

## Команды

Все команды через Makefile (или pnpm напрямую):

- `make install` — установка зависимостей
- `make dev` — dev-сервер на http://127.0.0.1:5173, проксирует `/api` на
  `http://127.0.0.1:8090` (acore-api); адрес проксируется переменной
  `API_PROXY_TARGET` из `.env` (образец — `.env.example`, секреты только там).
  В бандл переменная не попадает: фронт всегда зовёт относительные `/api/...`.
  Из корня сайта раздаётся и `static/` (иконки предметов); в `make build` он не
  копируется в `dist/`, в `make preview` не отдаётся
- `make build` / `make preview` — прод-сборка в `dist/` и её локальный показ
- `make lint` / `make typecheck` / `make test` / `make test-watch`
- `make test-e2e` — Playwright (требования ниже)
- `make api-gen` — перегенерировать `src/shared/api/schema.d.ts` из
  `../acore-api/openapi.yaml` (openapi-typescript). Коммитить вместе с
  изменением контракта.
- `make record-gifs` — перезаписать гифки README (`docs/img/`); те же
  требования, что у E2E, плюс `ffmpeg` в PATH. Скрипт —
  `scripts/record-gifs.ts` (Node ≥ 23 сам стирает типы).
- `make docker-build` / `make docker-up` / `make docker-down` — образ web в
  podman (Dockerfile multi-stage: node собирает dist, nginx раздаёт), compose
  поднимает контейнер на 8081 и проксирует `/api` на `API_UPSTREAM`
  (build-arg, по умолчанию `host.containers.internal:8090` — бэк на хосте).
  Автозапуск — quadlet-юниты `deploy/systemd/`. `CONTAINER_TOOL=docker` — там, где
  вместо podman стоит docker; `docker-build` перед сборкой проверяет, что якорь
  `proxy_pass http://127.0.0.1:8090;` жив в `deploy/docker/nginx.conf` (на него смотрит
  sed в Dockerfile; хостовый `deploy/nginx.conf` — его близнец).
- `make test-coverage` — те же тесты с отчётом покрытия (`@vitest/coverage-v8`,
  `coverage/` в `.gitignore`). Это диагностика: где тесты не бывают. Порогов
  (`thresholds`) сознательно нет — цифра, ради которой пишутся пустые тесты, хуже
  отсутствия цифры. Playwright в покрытие не входит: E2E гоняет chromium по HTTP, вне
  процесса, который инструментрует vitest.
- `make licenses-check` — лицензии `dependencies` против правила AGENTS.md
  (GPL-2.0-or-later, `Apache-2.0` не заводим): рантайм-зависимости бандлятся в `dist/`,
  поэтому их лицензия едет туда, что мы раздаём. Это allowlist — набор короткий, и
  новая рантайм-зависимость добавляется руками, так что «неизвестная лицензия» означает
  «никто не смотрел». Порог в `scripts/check-licenses.ts`.
- `make licenses-report` — то же по всему дереву, только печать: dev-зависимости тащат
  лицензии, которые нельзя убрать (сам eslint — `Apache-2.0`), поэтому блокировать по
  ним нельзя, но список видно.
- CI-таргеты они же локальные: `make ci-deps` (`pnpm install --frozen-lockfile`),
  `make ci-build` (сборка + проверки артефактов), `make ci-db` / `make ci-api`
  (`scripts/ci-stack.sh`: сид MySQL и запуск acore-api на 8090), `make ci-contract`
  (`api-gen` + `git diff`), `make ci-stack-down`. Секретов ни в одном нет — пароли это
  фикстуры одноразовой тест-БД из `testdata/init` соседнего репозитория.

## CI

GitHub Actions, `.github/workflows/` — три файла. Всё в них информационное: `main` не
защищён и ни одна проверка не required, поэтому красный прогон — сигнал человеку, а не
стена, и `continue-on-error` ни на каком шаге не ставим (кроме покрытия, оно справочное).

- `ci.yml` — job `checks` (`make lint`, `make typecheck`, `make test`; там же отчёт
  покрытия артефактом), job `build` (`make ci-build`: бандл, закоммиченный
  `src/routeTree.gen.ts` как артефакт генератора, отсутствие арта и `.env` в `dist/`,
  размер чанка с мягким warning'ом `BUNDLE_WARN_KB`) и job `stack` — чужой
  `_e2e-stack.yml`.
- `_e2e-stack.yml` — переиспользуемый workflow, его зовут `ci.yml` и `upstream.yml`.
  Кладёт acore-api рядом как `../acore-api` (так его ждёт `make api-gen`), стартует
  `mysql:8.4` service-контейнером с charset/collation из CI бэка и грузит базу его же
  `make ci-db` — фикстуры, которые считают наши спеки, живут в одном месте. Затем
  `make ci-api` (API на 127.0.0.1:8090, `API_AUTH_ENABLED=true` — та обстановка, под
  которой работает и `make dev`, и вход `global-setup.ts`), `make ci-contract` и
  `make test-e2e`. Своих сидов/дампов в этом репозитории нет и быть не должно: источник
  фактов — `testdata/seed` бэка. `static/` (2 ГБ арта) в CI не поднимается и не нужен:
  спеки, которые проверяют имена картинок, подменяют `/images/` однопиксельным PNG
  (`e2e/art.ts`) — без файла компонент меняет `<img>` на пустую рамку, и имя файла читать
  было бы негде. Само поведение битого файла покрывают юнит-тесты `IdentityIcon`/`ItemIcon`.
- `security.yml` — `pnpm audit` + лицензионный гейт, по push/PR и по расписанию;
  не required, чтобы чужая CVE не красила pull request.
- `upstream.yml` — тот же E2E-рецепт против `acore-api@main` по расписанию. Смысл:
  `ci.yml` работает против пина `acore_api_ref` (пока `main`), и разрыв контракта или
  сида с бэковой стороны должен объявляться отдельным прогоном, а не красным PR'ом
  ни в чём не повинной ветки.
- Пин `acore_api_ref` — красные строки в job'е `stack` из-за чужих изменений лечатся
  `make api-gen` (плюс фикстуры `src/test/fixtures/` и числа в `e2e/`, если сдвинулся
  сид) в том же PR, а не перезапуском. Когда в acore-api появятся теги, пин стоит
  перевести на тег.
- Версия Node в CI — из `.nvmrc`; pnpm — из `packageManager` (`pnpm/action-setup`),
  ставится `pnpm install --frozen-lockfile`, что заодно гейт на актуальность лока.
- В `.github/` комментарии по-английски (как везде в репозитории), действия только
  first-party + `pnpm/action-setup`.
- Значения в yaml пишем так, чтобы файл оставался валидным YAML: plain-скаляр не
  переносит `: ` внутри (в `run: ... || echo "текст: ещё текст"` двоеточие читается как
  начало пары), такие строки — блочным скаляром `run: |`. Проверка локальная —
  `python3 -c "import yaml,sys; yaml.safe_load(open(sys.argv[1]))" .github/workflows/x.yml`:
  сломанный workflow не запускается вовсе, а выглядит как красный прогон без единого
  джоба («error parsing called workflow» у вызывающего).

## Структура

- `src/routes/` — тонкий слой роутера: валидация search-параметров и проброс
  их в компоненты фич; никакой логики. Маршруты: `/` редиректит на
  `/characters`, `/characters` — список, `/characters/$name` — карточка одного
  персонажа (`GET /api/v1/characters/by-name/{name}`), открытая вкладка — `?tab=`
- `src/features/<feature>/` — `model.ts` (чистые функции без React: URL <->
  параметры API, сортировка, фильтры), `dto.ts` (zod-схемы ответов, прибинчены
  к типам контракта через `expectTypeOf`), `api.ts`, хуки Query,
  `components/` (презентационные компоненты, всё через props)
- `src/shared/` — `api/` (сгенерированный контракт, клиент `apiGet`,
  обработка RFC 9457 problem+json), `assets/` (пути к арту клиента: размеры
  `tiny/small/medium/large` и их нативные размеры в пикселах, расширение
  (`tiny` — gif, остальные — jpg), знамёна фракций `Icon/flags/` и знаки пола
  `icons/{male,female}.png` — то, чего в экспорте нет), `i18n/`
  (словари и `intlTag`), `format/` (даты в UTC, числа по локали, длительности
  и деньги)
- `src/test/` — MSW-сервер и фикстуры, снятые с живого API;
  `render-with-router.tsx` — рендер в memory-history роутере поверх
  `routeTree.gen.ts`, нужен компонентам с `Link`
- `static/` — арт, распакованный из MPQ клиента: иконки предметов, талантов и
  классов (`images/wow/icons/{tiny,small,medium,large}/<name>.{gif,jpg}` — в `tiny`
  это gif, в остальных jpg; 15/18/36/56 px), портреты
  `chr_<race>_<gender>_<class>0N` и эмблемы классов `class_<class>` в тех же
  каталогах, и только захардкоженные знамёна фракций
  (`images/Icon/flags/flag-{alliance,horde}-{small,medium,large}.png`, 13×16/16×23/25×35).
  В репозитория нет (`.gitignore`), вес ~2 ГБ; фронт знает только относительный
  путь `/images/...`. Нет каталога — картинки 404, карточка и список рисуют
  пустые рамки
- `e2e/` — Playwright-спеки, `global-setup.ts` (один API-вход на весь прогон,
  session раздаётся через storageState) и `art.ts` (`test` с подменой `/images/`:
  спеки, читающие имена картинок, не зависят от того, стоит ли экспорт)
- `deploy/nginx.conf` — пример продакшн-развёртывания: nginx раздаёт `dist/` с
  SPA-fallback, отдаёт `/images/` из `static/` (`try_files $uri =404`, без
  SPA-fallback) и проксирует `/api` на acore-api (адрес бэкенда — только здесь,
  фронт к нему не привязан)
- `deploy/docker/` — образ и compose: `Dockerfile` (multi-stage node→nginx,
  upstream `/api` печатается build-аргом `API_UPSTREAM` через sed — якорь
  `proxy_pass http://127.0.0.1:8090;` должен совпадать с `nginx.conf`,
  близнецом хостового `deploy/nginx.conf`) и `docker-compose.yml` (монтирует
  `static/` read-only в `/srv/acore-web/static`, путь — `ACORE_WEB_STATIC`)
- `deploy/systemd/` — quadlet `.container`/`.network` для автозапуска контейнера
  (user-level через `systemctl --user` + linger, либо system-level); это
  альтернатива compose для того же контейнера, не одновременно. `Volume=` в
  `.container` — тот же read-only mount иконок, что и в compose
- `scripts/` — вспомогательные скрипты: `record-gifs.ts` — запись GIF-демок для README
  (результат в `docs/img/`); `ci-stack.sh` — бэк, который обслуживает E2E: клон
  `../acore-api`, если его нет, `make -C ../acore-api ci-db` (init + `db/schema` +
  `testdata/seed`), сборка и запуск `bin/api` на 127.0.0.1:8090 с ожиданием `/readyz`;
  его лог и pid — в `.ci-stack/`, а не в `test-results/`, которые Playwright очищает на
  старте прогона; `check-licenses.ts` — лицензионный гейт (см. «Команды»)

Принципы:

- Единственный источник состояния списка — URL. Дефолты в URL не пишутся,
  мусор из URL падает в дефолты через `.catch()`, а не в ошибку. Сессия
  входа — не исключение из правила, а другой вид состояния: она в URL не
  идёт никогда, живёт в localStorage.
- Логика (модель, DTO, клиент) отделена от представления: React-компоненты не
  знают ни про fetch, ни про роутер напрямую.
- Типы API не дублируются руками: `schema.d.ts` генерируется, zod-схемы
  сверяются с ним тестами на типы — дрейф openapi.yaml ломает typecheck.
- Автодополнение поля `?guildName=` берётся из `/api/v1/catalog/guilds`
  (нативный `<datalist>`). Это только подсказка: фильтр остаётся на бэке, поэтому
  справочник кэшируется на 5 минут (`staleTime` — он читает таблицу гильдий, в
  отличие от статичных словарей) и при ошибке молча отсутствует, поле становится
  обычным вводом.
- Фон canvas'а документа (`html`/`body` в `src/index.css`) — тот же
  `--color-slate-950`, что у обёртки в `__root.tsx`: за границами прокрутки
  браузер показывает canvas, а не содержимое, и без этого правила overscroll
  светится белым. Там же `color-scheme: dark` — нативные скроллбары и
  контролы формы становятся тёмными.

## Вход

- `POST /api/v1/auth/token` (открытый маршрут) выдаёт HS256 JWT с TTL 1 час;
  refresh и отзыва на бэке нет, поэтому фронт хранит `{token, username,
  expiresAt}` (ключ `acore-web.auth`) и считает сессию мёртвой за 15 с до
  истечения (`sessionIsLive` в `features/auth/model.ts`).
- `/characters` и `/characters/$name` в `beforeLoad` без живой сессии уходят на
  `/login?next=<путь>`; `loginSearchSchema` из внешних URL делает дефолт, после
  входа фронт возвращается на `next`. Выход — только забыть токен локально
  (`logout` чистит и кэш Query).
- 401 на любом запросе-данных означает мёртвый токен: глобальный `onError`
  QueryCache стирает сессию и ведёт на `/login`. Ошибки входа подписываем
  сами по статусу (401 — пара, 403 — заблокирован/бан/бот, 429 — `Retry-After`
  в секундах из `ApiError.retryAfterSeconds`): `detail` problem-документа
  на английском при любой локали.
- Справочники `/catalog/*` публичны, но `Authorization` цепляется всем запросам
  (`authHeaders()` в model.ts) — это проще, чем различать по маршруту.
  Единственная копия сессии для UI — стор в `features/auth/use-auth.ts`
  (`useSession`/`currentSession`), его же читает guard.

## Арт списка персонажей

- Таблица рисует три картинки строки, не добавляя колонок: портрет
  `chr_<race>_<gender>_<class>0N` внутри ячейки имени (слева от ссылки), эмблему
  класса `class_<class>` в ячейке класса и знамя фракции в ячейке расы. Текстовые
  значения (`level`, `genderName`, `raceName`, `className`, имя, гильдия) печатаются
  как раньше — картинка ничего не подписывает и не заменяет, `alt` пустой, узел
  `aria-hidden`. Колонок больше не стало, индексы `td` в спеках не меняются.
- Имена файлов выводятся из числовых кодов ответа, а не из слов: `className` и
  `raceName` — данные (в `ruRU` они переводятся), коды расы/пола/класса — enum'ы
  из контракта. Словари кодов — `CLASS_ICON_STEMS`/`RACE_AVATAR_STEMS` в
  `features/characters/icons.ts`; там же размер (`medium`, 36 px — лицо и эмблема
  читаются, `large` 56 px раздул бы строку) и размеры знамени из `shared/assets`.
- Исключение в словаре рас: бэк отдаёт `Undead` (код 5), а экспорт подписывает их
  арт `scourge` — `chr_undead_*` не существует. DK рисуется в облике настоящей
  расы из ответа (`chr_human_male_deathknight04`), а не `scourge`: картинка не
  должна спорить с напечатанной расой.
- `0N` — возрастная группа портрета: 1–59 → `01`, 60–69 → `02`, 70–79 → `03`,
  80+ → `04` (клиент режет так же; экспорта для ванильных групп нет).
- Нет ассета под значение (раса вне WotLK-экспорта, у `?race=` коды до 21;
  класс 10; комбинация, которой в игре не бывает) — `IdentityIcon` рисует пустую
  рамку того же размера, как экипировка при битом файле; данные строки остаются.
- Фильтры (`?race=`, `?class=`, `?gender=`) рисуют арт в самих списках: у расы —
  оба лица, `race_<race>_male.jpg` затем `race_<race>_female.jpg` (мужчина первым:
  ряд называет расу, а не пол); у класса — эмблема `class_<class>`; у пола —
  `icons/{male,female}.png`, знак фронта, потому что экспортированных лиц нет без
  расы. Размер — `small` (18 px, 16 px у знака): `medium` удвоил бы панель.
- Нативный `<option>` картинки не носит, поэтому это свой `<ul role="listbox">`
  (`OptionList`): триггер не отдаёт фокус панели, а указывает на строку через
  `aria-activedescendant`; стрелки/Home/End/Enter/Escape/Tab работают как в
  нативном селекте, панель закрывается когда фокус уходит и по нажатию мыши вне
  неё — пока она открыта, на `document` висит слушатель `mousedown`: нажатие по
  строке лежит внутри контрола, поэтому клик строки успевает выбрать, а нажатие
  вне закрывает панель до клика по другой кнопке, то есть один клик по другому
  фильтру гасит эту панель и открывает свою. Доступное имя триггера —
  `<подпись> <выбранное>` (`Race NightElf`), поэтому оно не сталкивается с
  кнопками сортировки тех же слов. `FilterSelect` удалён.
- `?faction=` (`enum` контракта `all|Alliance|Horde`, регистр значим, дефолт не
  пишется) — сегмент из трёх кнопок по образцу `BotsFilter`, со знаменами строки в
  подписях (`flag-*-small.png`, 13×16 и 11×16); подписи кнопок — наш текст
  (`characters.factions.*`), значение `faction` строки по-прежнему печатается как
  пришло. Фракцию бэк выводит из расы (`/catalog/races` у каждой носимой расы её
  носит), NPC-расы не принадлежат ни одной. Несовместимую пару
  (`faction=Horde&race=4`) фронт не примиряет: бэк отвечает `total=0`, и список
  остаётся пустым без выдуманного объяснения; мусор вида `faction=horde` в схему
  не проходит и в URL не уходит (бэк на него — 400).

## Карточка персонажа

- Вкладки `Обзор · Арена · Таланты · Навыки` существуют только если в ответе есть
  блок за ними (`availableTabs(detail)` в `model.ts`). `Экипировка` — исключение:
  данные для неё лежат в отдельном эндпоинте, который карточка не запрашивал, поэтому
  вкладка предлагается всегда, а пустой ответ панель подписывает
  `character.equipment.empty`. Вкладка из URL без данных показывает Обзор, адрес
  при этом не переписывается; дефолтная вкладка в URL не пишется. Имя в пути
  регистронезависимо, заголовок печатает `data.name`.
- Имя вне `^[A-Za-z]{1,12}$` к API не уходит вовсе (`enabled` у запроса) — страница
  отвечает своей подписью `character.invalidName`; `404` — подписью
  `character.notFound`, а не detail'ом problem-документа: бэк отдаёт его по-русски
  при любой `?locale=`.
- Идентичность и гильдия — в шапке над вкладками; значения (кроме фракции) — ссылки
  в список с фильтром: `?race=`, `?class=`, `?gender=`, `?guildName=<точное имя>`.
- Таланты: `src/features/talents/`, вкладка рисует деревья как клиентский talent
  calc, а не таблицу очков. Два запроса, оба только пока вкладка открыта (`enabled`, как у
  экипировки): `GET /characters/by-name/{name}/talents` (`useCharacterTalents`,
  staleTime 30 с, не локализован — `locale` нет в URL и в ключе) и справочник
  `GET /catalog/talent-trees?class=` (`useTalentTrees`, staleTime 5 мин — читает
  dbc на запрос; класс берётся из уже загруженной карточки). Собираются по
  `talentId` (= `aowow_talents.id`); выученный id, которого нет в справочнике,
  печатается числом в подписи `talentTree.missing`, а не исчезает. Справка
  упала или пуста (класс без деревьев) — вкладка откатывается к старой сводной
  таблице из блока карточки (`CharacterTalentsPanel`).
- Сетка дерева: фон `backgrounds/<image>.jpg` 204×554 (отрисован клиентом),
  4 колонки × 11 рядов по 50 px, иконка заклинания `icons/medium/<icon>.jpg`
  36 px в ячейке (константы и пути — в model.ts, геометрия сверена с
  static/js/TalentCalc.js). Стрелы — SVG-линии из `requires[]`; ссылка на id,
  которого в дереве нет (известный пропуск DBC: 1756→1409), линии не рисует,
  узел остаётся. Эмблема ветки `trees/<image>.gif` (23×23) рядом с именем.
  Деревья класса рисуются все три всегда, даже с нулём очков. Тултип узла на
  hover/focus: имя, ранг (выученный; для неизученного — ранг 1, «следующий»
  ранг) и описание справочника, раскрытое `expand.ts` из поля `spellData`
  дерева (сырые колонки Spell.dbc): `$sN`/`$oN` = `basePoints + 1` (abs —
  знак уже в тексте), `dieSides > 1` → диапазон, `$h` = `procChance + 1` (cap
  100), `$d` = `durationMs` (0/отрицательный/2147483647 остаются кодом), `$aN`
  ярды, `$tN` сек, `$mN`/`$MN` — `basePoints + 1` / верх диапазона (вопреки
  openapi-прозе про miscValue — данные об этом однозначны, см. комментарий в
  expand.ts), `$xN`/`$n`/`$oN`, масштабированный `$/(K);код` (деление на K:
  мс→сек/мин, rage ×10; внутренний код может иметь `$NNNN`-квалификатор,
  дробь — 2 знака), замыкание `$NNNN<код>` за один шаг; `${…}` считается,
  только если резолвятся все листы. Нераскрываемое (`$AP`/`$SPH`/`$RAP`/`$mw` —
  статов нет ни в одном ответе — `$<…>`, `$G…;`, `$lsec`) печатается как есть.
  Имена веток/талантов и описания — enUS-данные справочника,
  в ruRU не переводятся.
- `talents.specs[]` — сборки, бит `specMask` (`spec: 1|2`) — их единственный
  id, названий сборок в базе нет, поэтому подписи «Сборка 1/2» — наши. `points` —
  сумма рангов талантов, а не число заклинаний. Вкладка есть и когда `talents`
  нет, но `hasSecondBuild: true` — пустая вторая сборка показывается с нулём очков
  и подписью `talents.open` (`buildsToOffer` в talents/model.ts доставляет её;
  в ответе сборки без очков отсутствуют). Переключение сборок — локальный
  `useState` панели, в URL не идёт; дефолт — активная
  (`activeSpec`, которого нет у односборочных). «Специализация»
  (`talentTree.spec`) — ветка с наибольшим числом очков показываемой сборки
  (`specializationTree`, то же правило, что `dominantTree` в characters/model.ts),
  это вывод фронта, а не факт бэка (см. acore-api discovery/…/03-spec.sql);
  у сборки без очков строки нет.
- Экипировка: `src/features/equipment/`, `GET /characters/by-name/{name}/equipment`.
  Ответ локализован (имена предметов переводятся), поэтому `locale` — в ключе запроса,
  в отличие от карточки. И gear, и словарь слотов запрашиваются только пока вкладка
  открыта (`enabled` у обоих хуков).
- Панель — 20 позиций области экипировки по словарю `/catalog/equipment-slots`
  (`equipmentGrid` в model.ts): пустые позиции рисуются, подписывает их словарь
  (у строки без предмета своего `slotName` нет); без словаря — только надетое,
  подписи `slotName` из строк. Порядок словаря, неизвестный бэку код и вторая строка
  на слот уезжают в конец, а не исчезают.
- Иконки: бэк отдаёт имя файла, путь строит фронт — `iconUrl` (`/images/wow/icons/
  large/<icon>.jpg`), файлы лежат в `static/` (см. Структура). Нет файла / нет
  каталога — `onError` рисует пустую рамку, данные плитки остаются. `alt` пустой:
  имя предмета рядом текстом.
- Цвета — константы фронта (`item-colors.ts`): качество 0..6 и цвета гнёзд 1/2/4/8
  чинятся по числовому коду, а не по подписи (`qualityName`/`colorName` — данные
  бэка, печатаются как пришли). Никаких агрегатов от фронта (средний ilvl, число
  зачарований) — только поля строки.
- `randomProperty` (суффикс экземпляра) — часть имени: фронт склеивает `name` и
  суффикс в одно имя, как клиент (`itemNameParts`), обоими половинками цвета
  качества; своей строки в фактах у него нет, а у суффикса без имени словаря
  рядом печатается код. `enchant` — отдельная строка плитки и с именем не
  склеивается. Суффикс бэк не локализирует, поэтому в `ruRU` имя читается пополам.
  `armor`/`block`/`requiredLevel` с нулём строки не печатают, `durability`
  отсутствует у того, что не изнашивается (в отличие от нуля), `containerSlots` —
  только у сумок.
- Коды внешнего вида (`skin`, `face`, `hairStyle`, `hairColor`, `facialStyle`) в
  DTO есть, на экран не выводятся: словаря названий у бэка нет, выдумывать его на
  фронте нечего. Тот же приём у неизвестных словарю `bracket`, `treeName`,
  `skillName` — показываем число, которое лежит в базе.
- Секунды (`totaltime`, `leveltime`) и медь (`money`) режут форматтеры
  `src/shared/format/`, слова единиц — из словаря; timestamp'ы печатаются в UTC
  (`Intl.DateTimeFormat` с явным `timeZone: 'UTC'`).

## Локали

Словари сообщений на фронте (`src/shared/i18n`), enUS по умолчанию; ruRU
`implements` форму enUS через `satisfies` — пропущенный ключ ломает typecheck.
Локаль переключается в шапке, хранится в localStorage и передаётся бэку
параметром `?locale=`. Для новой локали — добавить словарь, ключ переключателя
и тип `Locale`.

В словарь идут только те подписи, которых бэк не отдаёт вовсе (заголовки,
колонки, кнопки, плейсхолдеры, `gender`/`race`/`class` как названия колонок).
Значения, которые приходят в ответах (`genderName`, `raceName`, `className`,
`guild.name`, элементы `/catalog/*`), выводим как есть — даже если seed их не
локализует, своих переводов поверх не заводим. Имена гильдий из
`/catalog/guilds` (автодополнение поля `?guildName=`) — тоже данные.

## Тесты

- unit/component: `make test`, MSW перехватывает относительные `/api/...`
  запросы в jsdom; фикстуры в `src/test/fixtures/` — реальные ответы seed-БД,
  при смене seed их стоит обновить с живого API
- E2E: `make test-e2e`. Требования: запущенный бэк с seed-БД
  (`make run` в ../acore-api, слушает 127.0.0.1:8090) и установленный
  браузер Playwright (`pnpm exec playwright install chromium`). Vite-сервер
  speки поднимают сами (webServer в playwright.config.ts).
  Global setup (`e2e/global-setup.ts`) входит через API под `TESTUSER/passuser`
  и раздаёт сессию всем спекам через storageState; форма входа проверяется только
  в `e2e/auth.spec.ts` и не делает больше трёх реальных попыток — бэк ограничивает
  вход 10/мин на адрес и на имя (`API_AUTH_LOGIN_RATE`).
- Ожидаемые факты seed-БД, на которые опираются E2E: 58 персонажей, 51 бот и 7
  игроков, 26 мужских и 32 женских, 22 альянса и 36 орды (все 7 игроков — орда,
  `faction=Alliance&isBot=false` — 0, `faction=Horde&race=5` — 2), имя `Adnin`
  ищется по `?name=adnin`, 21 гильдия и 48 персонажа в них (10 безгильдийных).
  `?guildName=` — подстрока, как `?name=`:
  `sturg` — 2 (`Sturgeon Empire`), `dyn` — 4 (две гильдии), `of` — 17 (восемь
  гильдий), `sturg` + `race=4` — 1 (`Dalran`), `%`/`_` — 0 (спецсимволы — часть
  термина), `/api/v1/catalog/guilds` — те же 21 гильдия. Если seed поменяется —
  поправить спеки и фикстуры.
- Факты арта списка (спека `e2e/characters-list.spec.ts`; ассеты из `static/` спеке не
  нужны — `e2e/art.ts` отвечает на `/images/` однопиксельным PNG, и спека проверяет
  собранные `src`): `Tatasia` —
  `images/wow/icons/medium/chr_bloodelf_female_paladin04.jpg`,
  `.../medium/class_paladin.jpg`, `Icon/flags/flag-horde-medium.png`; `Adnin` —
  `chr_draenei_male_shaman04.jpg` и `flag-alliance-medium.png`; `Ylivoris` (уровень
  9) — `chr_nightelf_male_priest01.jpg`. Арт не добавляет колонок: текстовые
  значения на своих местах, `td` nth(2) — `80`, nth(3) — `Female`. Фильтры зовут
  тот же арт в `small`: ряд `BloodElf` — `small/race_bloodelf_male.jpg` +
  `race_bloodelf_female.jpg`, `Undead` — `race_scourge_*`, `DeathKnight` —
  `small/class_deathknight.jpg`, `Female` — `images/icons/female.png`; сегмент
  фракции — `flag-{alliance,horde}-small.png`. Фильтры — не `select`, а listbox:
  в спеках их триггеры ищут по `button` с именем `<подпись> <значение>`
  (`Race All`), опции — внутри `listbox` (в `datalist` поля гильдии тоже `option`).
  Панель закрыта по умолчанию и уходит с клика вне контрола — и по тексту, фокус
  которому не дать (`58 found`), и по другому фильтру; URL при этом не меняется, а
  `listbox` на странице один: клик по `Class All` над открытым списком рас гасит
  его и раскрывает свой.
  Сегмент фракции: `Horde` — 36, `Alliance` — 22, `All` снимает `?faction=` из
  адреса; `faction=Horde&race=4` — пустой список, `faction=horde` — 58 (мусор
  падает в дефолт).
- Факты карточек (`GET /api/v1/characters/by-name/{name}`, спека
  `e2e/character-card.spec.ts`): `Tatasia` — 5 вкладок, `2049 gold 70 silver 12
  copper`, `3 d 14 h 50 m`, 35 229 чести, 31/305 достижений, гильдия
  `Brotherhood of Twilight` ранга `Veteran`, одна сборка талантов на 71 очко
  (`Protection` 53, `Retribution` 18, специализация `Protection`), на вкладке
  талантов — три дерева паладина (по 26 узлов, 78 кнопок), `Holy` `(0 Points)`,
  `Anticipation — Rank 5 of 5`, в тултипе `Heart of the Crusader` код `$s1%`
  раскрыт в `additional 3%`, а формула `${$m1+0.07*$SPH+0.07*$AP}` у
  `Avenger's Shield` остаётся кодом (рядом раскрываются `Affects 3 total
  targets.  Lasts 10 s.`), `Improved Judgements — Rank 2 of 2` раскрывает
  `$/1000;s1` в `by 2 sec.`; `Auction` —
  только `Overview`, `Экипировка` и `Навыки`, `0 copper`; `Keles` — `Guild Master`
  с меткой `leader` и вторая сборка талантов открыта (`activeSpec: 2`): по
  умолчанию вкладка показывает сборку 2 (13 очков, `Holy` 10, `Benediction —
  Rank 1 of 5`), переключение на сборку 1 даёт 28 очков, `Retribution` 16 и
  `Benediction — Rank 5 of 5`; `Zanlatha` — 3 арена-тима (2 с меткой
  `captain`) и личные
  рейтинги по всем брекетам; `Nosuchchar` — `404`, своей подписью
  `character.notFound`; `Adnin2` — не ходит на API и даёт `character.invalidName`.
  Кросс-ссылки из карточки в список: `class=2` — 8, `race=10` — 15,
  `guildName=Brotherhood of Twilight` — 2.
- Факты экипировки (`GET /api/v1/characters/by-name/{name}/equipment`, спека
  `e2e/character-equipment.spec.ts`): словарь `/catalog/equipment-slots` — 20
  позиций 0..19 (`Head`..`Bag1`), в seed надетых от 5 до 19; `Tatasia` — 18
  предметов, пустые `Body` (3) и `Tabard` (18), `Planetary Helm` — ilvl 200, req 80,
  armor `1,760`, прочность `80 / 80`, зачарование `+37 Stamina and +20 Defense
  Rating`; `Cloudstrider's Waraxe` — `173–322 Physical` за `1,900 ms` и enchant
  `Blood Draining`; `Bulwark of the Noble Protector` — block 204; `Portable Hole` —
  сумка на 24 ячейки; `Auction` — 5 предметов, 15 пустых позиций; `Keles` — два
  предмета с `randomProperty` `of the Bear`, имена `Battleforge Girdle of the Bear` и
  `Battleforge Cloak of the Bear` (в `ruRU` — «Ремень боевого горна of the Bear»);
  иконки — `src` вида `/images/wow/icons/large/inv_helmet_130.jpg`
  (файл не проверяется, его в репозитории нет); в `ruRU` имена предметов
  переводятся (`Planetary Helm` → «Покров Вселенной»), `slotName`/`qualityName`/
  `invTypeName`/`stats[].name`/тексты зачарований остаются английскими. В seed нет
  персонажа без единого предмета — пустой ответ покрыт юнит-тестом на фикстуре
  `character-equipment-empty.json`.
- CI (см. «CI») гоняет те же наборы, отдельной тест-БД в этом репозитории нет: job
  `stack` грузит базу средствами бэка, поэтому числа выше проверяются против тех же
  фикстур, что и локальный прогон. Локально рецепт целиком: чистая MySQL (порт 3306 по
  умолчанию, `CI_DB_ROOT_PASSWORD` из фикстуры) → `make ci-db && make ci-api &&
  make test-e2e`; остановить бэк — `make ci-stack-down`.
- Покрытие — `make test-coverage`: на момент внедрения ~92% statements и ~87% branches,
  из непокрытого — тонкий слой `src/routes/` (его проверяют E2E-спеки) и переключатель
  локали. Порогов нет (см. «Команды»), отчёт смотреть по файлам, а не на итог.

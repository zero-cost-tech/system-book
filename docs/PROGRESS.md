# Current checkpoint
- Updated: 2026-12-27 11:32 (Asia/Irkutsk)
- Phase / task ID / status: Phase 9 / Q9.2 / blocked. Локальная задача Q9.1 завершена.
- Goal / acceptance criteria: подтвердить статическую выдачу на Vercel по §11, см. [ROADMAP](ROADMAP.md). Сейчас разрешена только локальная проверка.
- Completed and verified: F0.1–Q9.1. 27 модулей, 200 уроков, 400 заданий с 2192 вариантами, 32 задачи на перенос со 128 вариантами, 27 экзаменов. Авторская проверка в [CURRICULUM](CURRICULUM.md) и M01–M27. Учебник собран в dist.
- Changed files: README.md, docs, .gitignore, astro.config.mjs, tsconfig.json, playwright.config.ts, package*.json, src, public, scripts, tests.
- Tests/checks and actual results: npm ci, npm ls, npm audit (0), npm run check (353 файла и tsc), npm test (319), npm run build (231 HTML), CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e (464) прошли. Firefox и WebKit по 28 сценариев и по 5 после оптимизации. axe-core 230 × 2 и повтор 11 × 2 без найденных нарушений. [Методика и ограничения](QUALITY.md).
- Incomplete / known issues: §11 открыт. Vercel не проверен. Независимая экспертиза, экранный диктор, физический телефон и полевые метрики не проверялись. Первые замеры дали 87 на главной и одно событие 384 мс, в повторах превышения не воспроизвелись. Лабораторный INP 32–64 мс.
- Decisions or assumptions (link): [D01–D07](DECISIONS.md). D07 закрепляет зависимости за пределами диапазонов SVGO. При обновлении проверять SVG, аудит и сборку.
- Blockers and recovery: 2026-12-27 владелец оставил Vercel открытым. Нет разрешения на публикацию и связи с авторизованным проектом. Локальные серверы остановлены.
- NEXT ACTION: до изменения указания владельца оставить Q9.2 заблокированной. При отдельном разрешении проверить в astro.config.mjs output static и в настройках авторизованного проекта сборку npm run build с каталогом dist. На разрешённом адресе проверить прямой вход /lessons/m01/bits/, /lessons/m27/defense/, /exams/m27/, /progress/, 404, MIME, гидратацию и перенос. Результат и адрес занести в docs/QUALITY.md, повторно сверить §11.
- Following ready task ID: готовых локальных задач в ROADMAP нет. После Q9.2 сверить итог со всеми критериями §11.
- Git reference or worktree state, if available: master без коммитов. Файлы не отслеживаются. AGENTS.md и graft/ оставлены без изменений. git diff --check и git diff --cached --check чисты, новые файлы проверены отдельно.

## Recent history
- 2026-12-27 11:32 — Q9.1 — Локальная регрессия и проверка метрик завершены. Два запуска scripts/responsiveness.mjs по шесть измерений и повторный npm run check без ошибок. Сверены README и постоянная документация. Q9.2 заблокирована по указанию владельца.
- 2026-12-27 11:31 — Q9.1 — Замер INP доработан после тайм-аута отчёта при уходе, ввода до активации ползунка и восстановления другого варианта в повторном профиле. Успешный запуск с отдельными профилями показал 32/48/64 мс и 32/64/48 мс при CPU ×4.
- 2026-12-27 11:29 — Q9.1 — CHROMIUM_PATH=/usr/bin/chromium npm run test:e2e — 464 из 464 за 4,4 мин, включая все уроки и экзамены. По 200 снимков на 320, 1440 и с обратной связью.
- 2026-12-27 11:27 — Q9.1 — Прошла проверка всех 230 маршрутов, ссылок, MIME, имён якорей и сетевых запросов. Самый большой начальный JS 46 394 Б gzip, simd. Установлена тестовая web-vitals@5.1.0 в /tmp, node --check scripts/responsiveness.mjs прошёл. Весь набор Playwright ещё работает.

[Предыдущая история, от F0.1 до Q9.1](HISTORY.md)

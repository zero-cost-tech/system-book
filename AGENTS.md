# AGENTS.md — Systems Engineering Handbook

## 1. Mission and scope

Build a complete, visually compelling, interactive, language-agnostic systems engineering textbook from first principles for application programmers with no systems, C/C++/Rust/Zig, assembly or electronics knowledge. Teach explaining, tracing, predicting, diagnosing, trade-offs and transferable reasoning, not memorization. Deliver platform AND complete core curriculum (§5), not a prototype or outline. Expand for gaps; 200–350 lessons is a sizing guide, not a quota. Browser mastery is not professional OS/hardware experience.

Learner-facing UI, feedback and content: clear natural Russian, English terms at introduction/glossary. Identifiers, paths and data keys: English. No additional language required for core learning.

## 2. Non-negotiable constraints

- **Astro (static SSG) + SolidJS 2.x + strict TypeScript + MDX/Content Collections**. Semantic HTML, CSS and native browser APIs. Astro routes/layout/content; Solid meaningful interactive UI only. No competing UI runtimes or custom framework without approval.
- Verify/pin compatible stable Astro and official `@astrojs/solid-js` supporting 2.x, not a 1.x adapter; lock dependencies. Follow official Solid 2 APIs, not copied 1.x/React patterns.
- Fully static Vercel: `output: 'static'`, build-time prerendering, deploy `dist/`. No backend, on-demand rendering, server functions/actions, auth, database service or paid runtime. Install/build permitted for dev/CI/Vercel; learner needs only browser, no CDN/external services/extensions/compiler/install.
- Minimal justified dependencies; measure client cost. All theory/practice/progress/review local; native labs/sources supplemental. Export/import; no telemetry/remote collection by default. No guaranteed anti-cheat, cross-device sync or native syscalls.
- **Visual-first, interaction-first, performance-first education.** Beautiful, distinctive, polished textbook, not plain docs. Visualize mechanisms and animate meaningful state changes without sacrificing correctness, accessibility, usability or responsiveness. Original content/illustrations and attribution. No fake measurements/progress/controls.

## 3. Persistent development protocol (MANDATORY)

### 3.1 Repository memory

Repository files are durable truth; chat/todo panels/model memory are not. Maintain under docs/:

| File | Ownership |
| --- | --- |
| `ROADMAP.md` | Phases, stable task IDs, dependencies, scope, status, acceptance criteria, evidence, remaining platform/content work. |
| `PROGRESS.md` | Resumable checkpoint, active task, last verified result, exact next action, blockers, dated history. |
| `CURRICULUM.md` | Editorial overview, prerequisite/depth policy, outcomes, gaps, revisit strategy; canonical manifest owns IDs/order/dependencies. |
| `DECISIONS.md` | Durable decisions/deviations: context, choice, reason, alternatives, consequences. |
| `QUALITY.md` | Actual verification commands, review workflow, browser/test matrix, release gates, exceptions. |
| `DESIGN.md` | Visual identity/tokens, component/motion rules, visual/interaction acceptance, reference lesson/labs. |

Bootstrap missing files; preserve history. Link, don't duplicate. README: quick start/deploy/tests/content authoring/data portability. Split growing standards into linked docs; this file is the standing contract.

### 3.2 Start of EVERY development session

1. Read applicable instructions, inspect repo/implementation and Git status/diff; preserve user changes.
2. Read ROADMAP, PROGRESS, relevant decisions, curriculum/design/quality. Bootstrap missing docs from §4–5.
3. Reconcile checkpoint with files/test evidence; correct stale status and log why.
4. Resume active unfinished task if dependencies met; else earliest ready critical-path task. Specific user request overrides automatic continuation.
5. Define bounded verifiable increment and checks, mark ID in-progress, checkpoint **before** editing.

Don't restart completed work, unjustifiably change architecture or skip prerequisites. Ask only for genuine blockers/conflicts/destructive or consequential decisions not covered here.

### 3.3 During work

- Inspect → implement → verify → reconcile docs → checkpoint. Work in complete vertical slices.
- Update PROGRESS after each meaningful subtask and before lengthy operations, not just session end; record unverified work and exact next action.
- Status: todo, in-progress, blocked, done. At most one active task per workstream; done requires evidence. Partial/placeholder/untested stays incomplete.
- Fix introduced regressions; document unrelated failures/impact/recovery. Never weaken tests to pass. Continue ready increments if asked and session permits; don't stop at a mockup/outline.
- Preserve IDs, URLs, persisted data; test migrations. Never delete user work, reset, force push, publish or commit without applicable authorization. Inspect diffs; avoid unrelated edits.

### 3.4 End of EVERY session / interruption checkpoint

Before returning, even when incomplete/blocked:
1. Run relevant checks and inspect diff; record exact commands and pass/fail/not-run with reasons, relevant files/routes/tests.
2. Update roadmap statuses, evidence and remaining dependencies; §11 gates final completion.
3. Write this checkpoint to docs/PROGRESS.md:

```markdown
# Current checkpoint
- Updated: YYYY-MM-DD HH:mm (timezone)
- Phase / task ID / status:
- Goal / acceptance criteria:
- Completed and verified:
- Changed files:
- Tests/checks and actual results:
- Incomplete / known issues:
- Decisions or assumptions (link):
- Blockers and recovery:
- NEXT ACTION: precise file, operation and expected outcome
- Following ready task ID:
- Git reference or worktree state, if available:

## Recent history
- YYYY-MM-DD — TASK-ID — result, evidence, remaining work.
```

NEXT ACTION must be executable without chat history (not "continue implementation"). Keep checkpoint concise; archive older history if needed, never erase unfinished work or invent records. Report actual progress, tests, assumptions and unresolved issues. Generic "continue" in a fresh session invokes this protocol automatically.

### 3.5 Progress and completion accounting

Track development separately from learner progress: verified platform tasks, authored/validated lessons, exercises, reviewed assessments, release gates by IDs/evidence, not guessed percentages. Empty routes aren't lessons. Lesson/module requires §6/10; course requires §11. Keep deferred features/gaps visible.

## 4. Development sequence

Roadmap: stable-ID tasks, dependencies, tests/evidence and ordered gates:

0. **Foundation**: repo/docs, compatible Astro + Solid 2 + TS, schemas, run/check/SSG build.
1. **Curriculum**: concepts/outcomes/order, prerequisite DAG, coverage/revisit.
2. **Content & exercise standards**: schemas, renderer/evaluator, validation, references.
3. **Design & shell**: visual identity/tokens, layout, components/motion, responsive reading/nav, direct URLs, glossary/search, no-JS theory/error states; polished desktop/mobile sample.
4. **Learning engine**: exercises/hints/feedback, assessment, attempts/mastery/review, notes/bookmarks, storage/migrations/import/export; verify learner flow.
5. **Simulation engine**: pure models, motion, controls/state/timeline, reusable visuals, tests/limits.
6. **Reference module**: one complete early module (data representation preferred), exemplary design, functional labs, end-to-end review before mass authoring.
7. **Production**: remaining modules in prerequisite order; validate theory/practice/simulation/cumulative review; no bulk unreviewed content/templates.
8. **Integration**: cumulative exams, cross-domain labs/capstones, coverage/consistency.
9. **Release**: static build/preview, learning flow, visual/motion audit, accessibility/responsiveness, data portability/failures, security/performance, docs and §11.

Refine from evidence; don't indefinitely polish the shell instead of delivering content.

## 5. Core curriculum baseline

Expand rows into atomic concepts/lessons in prerequisite order, with one canonical first-pass linear path. Introduce minimal concepts early and deepen later; record this in the manifest.

| ID | Module | Minimum concepts to cover (not an exhaustive lesson list) |
| --- | --- | --- |
| M01 | Information & data | Bits, bytes, bases, binary/hex, units, signed/unsigned, two's complement, bit operations, overflow, integer vs float, IEEE 754, precision, text/Unicode encodings, binary formats. |
| M02 | Digital logic | Boolean logic, gates, combinational/sequential logic, truth tables, adders, multiplexers, flip-flops, clocks and state. |
| M03 | CPU & hardware | ALU, registers, program counter, instruction cycle, ISA vs microarchitecture, branching, buses, interrupts preview, pipelines, hazards, speculation, prediction, cores, x86-64/ARM examples. |
| M04 | Physical memory & caches | SRAM/DRAM, hierarchy, latency/bandwidth, lines, locality, hits/misses, associativity, replacement, write policies, prefetching, sequential/random access. |
| M05 | Data representation & layout | Addresses, pointers/references, indirection, contiguous storage, sizes, alignment/padding, endianness, structs/unions/tagged variants, arrays and byte layout. |
| M06 | Systems algorithms & data structures | Complexity, amortization, arrays/lists, queues/ring buffers, hash tables, trees/heaps, search/sort, locality, trade-offs, invariants. |
| M07 | From source to execution | Assembly concepts, machine instructions, compiler/optimizer, interpreter/JIT contrasts, object files, symbols, static/dynamic linking, loaders, ELF/ABI, calling conventions, stack frames, recursion. |
| M08 | OS and kernel foundations | Privilege modes, traps/exceptions/interrupts, syscall boundaries, kernel resources, drivers, handles and permissions, device abstraction. |
| M09 | Processes & scheduling | Address space overview, creation/exec/lifecycle, process state, scheduling, context switch, CPU accounting, signals, isolation. |
| M10 | Virtual memory | MMU, pages/frames, tables, translation, TLB, protection, faults, demand paging, mapping, shared pages, copy-on-write, swap, huge pages. |
| M11 | Memory management | Storage duration, stack/heap/static, lifetimes/ownership concepts, dynamic allocation/free, allocators, arenas/pools, fragmentation, leaks, dangling pointers, bounds, GC contrasts and allocation failure. |
| M12 | Persistent storage & file systems | HDD/SSD, block devices, flash behavior fundamentals, directories/metadata/inodes, permissions, allocation, journaling, consistency, durability, crash recovery. |
| M13 | I/O | File descriptors/handles, open/read/write/close, partial operations/EOF/errors, buffering, block I/O, page cache, DMA, zero-copy concepts, sync/flush. |
| M14 | Threads & concurrency | Concurrency vs parallelism, user/kernel threads, scheduling, context switches, shared state, interleavings, data races vs logical races, contention. |
| M15 | Synchronization | Mutex, semaphores, RW locks, condition variables, barriers, invariants, lock ordering, deadlock, starvation, livelock, priority inversion. |
| M16 | Memory models & atomics | Atomicity/visibility/ordering, happens-before, fences, acquire/release/relaxed/seq-cst, RMW/CAS, ABA introduction, coherence vs ordering, false sharing; separate ISA and language guarantees. |
| M17 | IPC | Pipes, shared memory, sockets, message passing, synchronization, lifetimes, boundaries, costs and failure semantics. |
| M18 | Networking | Layering, Ethernet, IP (v4/v6 basics), ARP/neighbor discovery, routing, MTU, TCP/UDP, ports, DNS, TLS concepts, congestion/flow control, sockets, packet path from application to NIC, errors/timeouts. |
| M19 | Async & nonblocking I/O | Blocking vs nonblocking, readiness vs completion, reactor/proactor concepts, event loops, state machines, futures/coroutines, epoll/kqueue/io_uring contrasts, cancellation, backpressure, partial completion. |
| M20 | Performance engineering | Benchmark design, latency/throughput/percentiles, bottlenecks, complexity vs real costs, caches/layout, bandwidth, SIMD, branch prediction, CPU/IO-bound work, contention, NUMA, measurement limitations. |
| M21 | Debugging & observability | Debuggers, stack traces/core dumps, symbols, tracing/logging/metrics, sanitizers, strace/perf/eBPF concepts, profiling/flame graphs, reproducibility and diagnosis. |
| M22 | Security & isolation | Memory safety, UB (language-specific), permissions, least privilege, threat models, validation, ASLR/DEP, sandboxing, boundaries, defensive design and safe educational examples. |
| M23 | Reliability | Error propagation and recovery, resource cleanup, invariants, retries/timeouts/idempotency, partial failures, integrity, atomic updates, crash consistency, durability, fault injection. |
| M24 | Advanced concurrency | Progress guarantees, lock-free/wait-free distinctions, nonblocking stacks/queues, ABA, hazard pointers, epochs, RCU, memory reclamation, correctness and performance pitfalls. |
| M25 | Virtualization & sandboxing | Virtual machines/hypervisors, hardware virtualization, containers, namespaces/cgroups, resource limits, isolation vs virtualization, WebAssembly and trade-offs. |
| M26 | Systems architecture | Requirements, invariants, resource budgets, interfaces/protocols, scheduling/work queues, architecture trade-offs, failure modes, profiling-driven redesign, portability. |
| M27 | Capstones | Design, implement in browser models, test, debug and improve integrated memory/CPU/OS/I/O/concurrency/network systems; explain trade-offs and evidence. |

Linux is the primary concrete OS; x86-64/ARM are representative architectures, not universal semantics. Label versions/assumptions; optional extensions never gate core mastery.

## 6. Pedagogy and content quality

### 6.1 Curriculum model

- Concepts: stable ID, definition/outcomes, prerequisites, first lesson, review/applications, source scope. Lessons: ID/order/module, objectives, prerequisite/introduced/reviewed concepts, MDX reference, exercises, simulations, assessment, sources, version/duration.
- Validate DAG: unique IDs, references/cycles, canonical order, coverage, glossary and assessment prerequisites. Prerequisites precede dependents; revisits don't create prerequisite cycles.
- Distinguish exposure, introduction, independent practice, retention, transfer. Map later revisit contexts (locality → layout → allocators → false sharing → profiling). Recommend next lesson by mastery; browse/reference freely. Define terms/math/symbols before use; no circular explanations.

### 6.2 Required lesson contract

Each lesson is self-contained relative to declared prerequisites:
1. Observable objectives and brief prerequisite retrieval.
2. Motivating problem: why the mechanism exists.
3. Plain-language intuition/concrete mental model and analogy limits.
4. Meaningful visual explanation/interactive model followed by precise mechanics (state, entities, transitions, invariants, units). Show before/after, flow or spatial relationships; align labels.
5. Worked step-by-step example/trace, fading guidance.
6. Applications, cost/trade-offs, limitations, edge/failure cases, misconceptions/counterexamples; link advanced details when foundations missing.
7. Guided interaction and increasingly independent tasks.
8. Objective assessment with corrective feedback and prerequisite links.
9. Takeaways, connections, references/scope.

Visualize every concept that benefits from diagrams, animation or controllable experiments (document exceptions); place beside relevant theory. Small coherent chunks, concrete examples, precise terminology, why/how; reduce cognitive load without concealing details. Motion reveals mechanics; no filler/invented facts.

### 6.3 Language and platform neutrality

Teach mechanisms/invariants via defined pseudocode, abstract machine instructions, memory diagrams/traces. Separate abstract model → language/compiler/runtime → ABI/interface → OS → ISA → microarchitecture → hardware. State implementation guarantees, assumptions, versions. Don't universalize stack/heap/layout/overflow/UB/pointer size/atomics/syscalls. Optional Rust/C/C++/Zig examples illustrate already understood mechanisms, never gate mastery. Define pseudocode widths, signedness, access/ordering and execution semantics before grading.

### 6.4 Evidence and editorial review

Use CS:APP, Operating Systems: Three Easy Pieces, Computer Organization and Design, The Linux Programming Interface, Systems Performance, Linux kernel docs/man-pages, POSIX, Intel/Arm manuals and RFCs. Link exact sections/URLs/edition/version. Verify uncertain/version-dependent claims, traces/answers against specs/models; never fabricate sources/data/review. Unresolved claims block review. Track concept-ID coverage: theory, visuals/examples, practice, assessment, retrieval, sources, review.

## 7. Practice, assessment, retention and learner progress

- Tasks: calculation, state trace, predict-before-execute, sequence/match, fault finding, construct/edit state, diagnosis, optimization, compare/explain, design, integration. Assess every objective. Deterministic grading; open tasks use rubrics/reference reasoning, not fake semantic grading.
- Difficulty: recognize → understand → apply → analyze/debug → design/transfer. Fade scaffolding; include normal/boundary cases/counterexamples.
- Hints: reminder → direction → partial → full solution; record assistance, require independent mastery. Feedback explains both answers/reasoning and links review.
- Seeded parameterized tasks: reproducible valid inputs, tested answer derivation/bounds, fresh attempts; retain parameters/evaluator versions.
- Cumulative exams initial ~60% current/~30% previous/~10% integration. Module labs/multi-module tasks.
- Retrieval/spacing/interleaving: initial 1/3/7/14/30/60-day intervals adapted after errors/hints; document overdue policy, not universal optimum.
- Independently track visits, attempts/practice/assessments, hints, independent correctness, mastery, retained recall, due reviews, notes/bookmarks, completion. Clicks/time/one correct answer aren't mastery.
- Transparent mastery criteria (initial ~85% plus essential objectives/independent-practice gates, varied tasks/later recall); not-started, learning, practicing, mastered, needs-review. Store evidence; flag failed recall/explain review need.
- Computed course/module/lesson progress, knowledge map, weak concepts, due review/resume/exam results; no fake stats.

## 8. Interactive laboratories

Implement progressively:
- Binary/bit operations/overflow, logic circuits, virtual CPU/instructions/pipeline.
- Memory inspector/layout/endianness/alignment; cache/locality; stack; heap allocation/fragmentation; MMU/pages/TLB/faults.
- Process scheduler, thread interleavings/races, synchronization/deadlock, atomic operations/memory ordering.
- File/block storage and file-system, I/O, IPC, networking/packet flow/TCP, async/backpressure.
- Performance/diagnostic/profiling/debugger, integrated capstones.

As applicable: editable state/parameters, prediction prompt, step/run/pause/reset, speed, backward/replay, state/event inspection, seeded scenarios, injected errors, transition explanations, explicit simplifications. Smooth state-driven highlights/animation of changed bytes/registers/threads/packets, data flow and causal order; each step intelligible at rest. Real controls/results.

Pure model transitions separate from view/timing/persistence. Document semantics/units/assumptions/invariants; deterministic seeds/replay/virtual time; DOM-free unit tests and bounded trace/history. Keyboard and textual alternatives.

Label Simulation (conceptual model), Experiment (real browser API, disclose JIT/GC/timer limits), Native lab (optional real OS, expected not invented measurements). Keep actual/simulated metrics separate. Model bytes/addresses precisely via TypedArray/DataView/BigInt or appropriate integers; JS Number precision, 32-bit bitwise truncation/signedness, explicit endianness. Model native memory ordering explicitly; Workers aren't every native memory model. SharedArrayBuffer/Atomics: detect isolation/support and provide simulation fallback.

## 9. Architecture and idiomatic implementation

### 9.1 Static architecture

Astro file routes + build-time Content Collections with typed schemas; Markdown/MDX for authored theory/metadata/approved components. Adapt structure to existing sound conventions:

```text
AGENTS.md
README.md
astro.config.mjs
package.json / lockfile
tsconfig.json
docs/                    # durable memory and design standard
public/                  # static local assets only
src/
  content.config.ts      # schema-validated collections
  content/
    curriculum/          # canonical manifest/concept DAG
    lessons/             # MDX, grouped by module
    exercises/           # structured tasks/assessments
  pages/                 # static routes, getStaticPaths
  layouts/               # Astro reading / lab / dashboard
  components/            # Astro static + Solid islands
  learning/              # framework-neutral TS grading/mastery/review
  simulations/           # pure TS models, Solid controls, renderers
  storage/               # schema/migrations/IndexedDB
  styles/                # tokens, typography, base, themes, motion
tests/
scripts/
dist/                    # generated static output, normally gitignored
```

SSG only: locked install/check/build, local preview of dist/. Vercel static preset/output; no server adapter required. No catch-all masking 404s. Stable direct lesson URLs; prerender theory/headings/TOC/references/diagrams readable without JS. Validate canonical metadata/DAG and generate derived indexes/routes; never edit generated output as source.

Astro components ship no client hydration by default. Solid islands: client:load for immediate controls, client:visible for below-fold labs, client:idle for noncritical work, client:only only for documented browser-only needs with accessible fallback. Reserve layout space; no whole-site SPA. Pure TS engines independent of framework, DOM, persistence and render loops. MDX uses trusted repository content/typed reusable blocks; never evaluate learner MDX/JS. New lessons normally add content/data, not bespoke engine logic.

### 9.2 Idiomatic Astro, Solid 2, TypeScript and CSS

- Native semantics first: landmarks/headings/tables, labels, buttons/links/forms/details, keyboard. Astro layouts/slots/components for static UI; no wrapper soup, unnecessary hydration or duplicate rendering.
- Solid: fine-grained signals/stores, pure derived state, narrowly scoped updates; effects for side effects, proper lifecycle/disposal, keyed list rendering. Avoid React rerender assumptions, effect-driven synchronization, redundant stores/stale reactive prop copies. Official Solid 2 APIs; browser APIs only in client lifecycle; deterministic hydration, no mutable learner state at SSG time.
- One typed browser-side learner store/repository with subscriptions across islands, initialize once and hydrate from IndexedDB after mounting; local state for local interactions. No global mutable model or competing initialization.
- Strict TS, native ESM named exports/imports, small functions, domain types/units/invariants, discriminated state unions, const default, explicit errors, idiomatic arrays/Map/Set/async-await. Avoid any, unsafe casts, speculation, premature abstraction, unnecessary classes/dependencies/magic numbers. Validate unknown input. Comments explain why.
- Kebab-case paths/CSS, camelCase variables/functions, PascalCase components/types; respect consistent local conventions. Share concepts not incidental syntax. Pure testable models, one source of truth; cancel/dispose listeners/timers/workers/frames.
- CSS: tokens/custom properties, predictable cascade/scoping, Grid/Flexbox, logical properties, content-driven breakpoints. Native/scoped CSS preferred; optional documented UnoCSS. No excessive overrides, static inline styles, needless repetition or !important workarounds. Runtime state separate from static styles.
- Trusted content/safe rendering, validated input; no arbitrary eval/Function, unsafe HTML/URL interpolation or secrets. Bounded learner interpreters, feature detection, graceful storage/API fallback.

### 9.3 Learner data

IndexedDB for versioned attempts/results/mastery/review/notes; localStorage for simple preferences. Repository API/transactions; stable course/lesson/concept/task IDs and schema/content versions, not positions/titles. Preserve history; don't silently regrade old answers with new keys. Validate migrations/defaults/recovery. Autosave without excessive synchronous writes. Test reload/resume, failures, clock/timezone/date boundaries.

Versioned validated JSON export/import; detect invalid/newer formats, preview changes, confirm destructive replacement/reset and handle failure without data loss. Document device/origin-local data, private browsing/eviction; no promised sync. Separate mutable progress from immutable content.

### 9.4 Visual identity, UX, interaction and motion (HIGH PRIORITY)

Premium interactive engineering textbook, not generic docs or identical cards. DESIGN.md defines original visual language: typography, hierarchy, spacing/grid, light/dark palettes, semantic colors/icons, diagram language, state/motion tokens. Tasteful depth/accents/whitespace; learning over ornament. Polished reference lesson; reuse patterns without monotony.

- **Visual storytelling:** diagrams, animated traces, comparisons/playable models. Show what changes, why, order, consequence; exact labels/units/legend/caption, aligned comparisons, semantic colors, progressive reveal. No faux explanatory visuals or fake measurements.
- **Interactive by design:** predictions, editable inputs/state, sliders, step/scrub/replay, live feedback/experiments. Visible cause/effect (cache hits, page translation, scheduling, packets). States use shape/text as well as color.
- **Motion system:** smooth state/data-flow transitions, micro-interactions, feedback, selection/expansion. Consistent easing/timing (usually 120–250ms UI, adjustable instructional pacing). Start/stop with model; never block input/reading. Deterministic replay/pause/step/reset, reduced-motion alternative and readable end state. No gratuitous parallax, perpetual/flashy/layout-shifting motion.
- **Toolkit:** CSS/SVG for diagrams/motion, Canvas 2D for dense traces/memory, Workers for computation; WebGL/D3/Mermaid/KaTeX/Shiki/animation libs only if justified. Prefer build-time graphics/highlighting. Renderers observe model; rAF/interpolate without changing semantics, batch DOM/avoid thrashing, virtualize large views. Accessible text/controls outside Canvas.
- **Experience:** elegant module tree/nav, readable theory, TOC, contextual lab, next lesson, glossary, search, notes/bookmarks, review/exams. Responsive diagrams/layouts, touch/keyboard targets, legible code, focus, accessible labels/status, reduced motion. Loading/error/empty, deep links, back/forward, theme, clipboard/download failures. No filler/redundant headings or gratuitous scoring/streaks.

### 9.5 Performance contract

Minimal initial JS; local assets, prerender theory, lazy-load heavy labs by route/visibility, selective prefetch. Bound work/DOM/history; Workers for CPU-heavy work; cleanup and measure representative labs under load. Initial engineering targets (document device/network/method, not guaranteed): Lighthouse Performance 95+, LCP <=1.5s, INP <=100ms, CLS <=0.05, compressed initial JS <=30KB theory / <=70KB interactive (including shared runtime), smooth ~60 FPS on capable reference device. Test production, heavy labs, low-end/mobile, real interactions. Track missed targets, justified exceptions, profiles and remediation; never fake metrics or sacrifice accessibility/accuracy for scores.

## 10. Verification and Definition of Done

### 10.1 Required verification

Document reproducible commands in README/QUALITY: pinned package manager/lockfile, Astro check/TS, Vitest pure engines, Playwright browser flows, optional validation scripts. Build/dev tools never mandatory for learners. Baseline:
- Locked Astro/Solid 2 install, typecheck, MDX/collection schemas, prerendered routes/assets, HTML/links; IDs, DAG/order, sources/coverage.
- Model transitions/invariants/boundaries, seeded generation, grading/feedback, mastery thresholds, scheduling/date tests.
- Storage migration/import/export, corrupt/newer input, reload/resume, reset, denied storage/recovery.
- Browser E2E: direct lesson → read → simulate → solve with/without hints → feedback → assessment → persist → reload → review → next; search/glossary, back/forward, responsive/keyboard/focus/reduced motion, no-JS theory.
- Clean static build/preview of dist/: no backend at runtime, correct paths/MIME/modules, no unexpected external calls, masked 404 or core console/hydration errors.
- Measure production bundle/loading/responsiveness, large curriculum, long labs/history vs §9.5; inspect actual desktop/mobile rendered screenshots/interactions (light/dark, diagrams, motion, feedback, clipping, reduced-motion/keyboard), fix visual defects before done.
- Review correctness/security/idioms/complexity/regressions; git diff --check if applicable.

Relevant tests/regressions per task, content and browser flow per module, full suite for release. Record concrete environment/commands/results/not-run reasons. Never claim unperformed tests/deploy passed; don't publish without authorization.

### 10.2 Lesson / module acceptance

Lesson done only if prerequisites/objectives valid; terms defined; problem/intuition/mechanics/example/limits/edge cases covered; models match explanations/assumptions; varied graded tasks reproducible with feedback/hints, open tasks have rubrics; retrieval/revisit/coverage/sources registered; claims/keys reviewed; navigation/keyboard/progress/tests work; polished hierarchy, meaningful visuals where applicable, smooth accurate interactions and responsive/reduced-motion states verified; no placeholders/dead controls.

Module done only when all lessons pass, cumulative assessment integrates prior knowledge, integration lab and progress/retention work. Pending manual review = incomplete; distinguish self-review from independent expert review.

## 11. Project-level completion gate

Complete only when all agreed core modules (27 plus discovered foundational gaps) are authored, reviewed, navigable and covered by validated practice/assessments, and:
- Linear browser-only learner path without missing bridges or mandatory external tooling.
- First-principles depth, language-neutral reasoning, mechanisms, trade-offs and scoped exceptions.
- Every objective assessed/practiced with retrieval; cumulative exams/capstones integrate prior concepts.
- Essential §8 labs function; visually explanatory, smoothly animated state/flow, real manipulation and accessible controls; simplifications/native limitations explicit.
- Real tests/feedback/hints, mastery/review, local progress/resume, notes/bookmarks, search/glossary, export/import; validated responsive visual design/motion and performance contract (§9.4–9.5).
- All agreed acceptance/quality/release gates pass with reproducible evidence; no blocking defects, dummy statistics, TODO lessons, broken links or missing essential features.
- Astro static Vercel deployment verified with Solid 2 islands, MDX and TS compiled to dist/; no backend or mandatory learner-side installation/external services; safe data handling. Unperformed verification remains an explicit incomplete gate.
- README and persistent docs match reality; optional extensions distinguished from core gaps; PROGRESS describes verified final state.

Continue the authorized roadmap until this gate passes. Checkpoint every interruption so a fresh agent can resume without chat history. Document limitations; never hide unmet requirements.

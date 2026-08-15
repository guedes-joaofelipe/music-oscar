---
name: spec-driven-development
description: Applies spec-driven development (SDD) practices using GitHub spec-kit conventions. Reads and writes spec artifacts under `.spec/`. Use when writing feature specs, user stories, acceptance criteria, requirements, implementation plans, or when the user asks to specify, plan, or break down features before coding.
---

# Spec-Driven Development

Define **what** and **why** before **how**. Specifications guide implementation — they are not discarded scaffolding.

Based on [GitHub spec-kit](https://github.com/github/spec-kit).

## Core Principles

1. **Intent first** — specs describe outcomes and user value, not tech stack (tech belongs in the plan phase).
2. **Independently testable slices** — each user story is a viable MVP on its own.
3. **Prioritized journeys** — P1 is the most critical; lower priorities build on P1.
4. **Measurable success** — criteria must be verifiable without referencing implementation.
5. **Explicit gaps** — mark unknowns with `[NEEDS CLARIFICATION: ...]` instead of guessing.
6. **Multi-step refinement** — spec → clarify → plan → tasks → implement; never skip straight to code for non-trivial work.

## SDD Workflow

```
Constitution → Specify → Clarify → Plan → Tasks → Analyze → Implement
     │            │         │        │       │        │          │
 principles    what/why   resolve   how/    actionable  coverage   build
               to build   gaps      stack   checklist   check
```

| Phase | Artifact | Focus |
|-------|----------|-------|
| Constitution | `.spec/constitution.md` | Project principles, quality bars, constraints |
| Specify | `.spec/<feature>/spec.md` | User stories, requirements, success criteria |
| Clarify | updates to spec | Resolve `[NEEDS CLARIFICATION]` items |
| Plan | `.spec/<feature>/plan.md` | Architecture, tech stack, file structure |
| Tasks | `.spec/<feature>/tasks.md` | Ordered, independently completable tasks |
| Implement | code + tests | Execute tasks against spec and plan |

All spec artifacts live under `.spec/`. One subdirectory per feature.

## Reading Specs Before Implementation

Before writing code for any feature:

1. **Read** `.spec/` — start with `.spec/constitution.md` if it exists, then `.spec/<feature>/spec.md`, `plan.md`, and `tasks.md`.
2. **Treat specs as source of truth** — implementation must satisfy FRs and acceptance scenarios; do not contradict the spec without updating it first.
3. **If no spec exists** for the requested work, write one in `.spec/<feature>/spec.md` before implementing (unless the change is trivial per "When to Write a Spec" below).

## When to Write a Spec

**Always** before implementing:
- New features or pages
- Multi-file changes
- Behavior with user-facing impact
- Anything the user describes at feature level

**Skip** for: typo fixes, single-line bugs with obvious fix, dependency bumps with no behavior change.

## Spec Authoring Rules

### User stories

- Write as user journeys in plain language.
- Assign priority (P1, P2, P3…).
- Include **Why this priority** and **Independent Test** for every story.
- Use Given/When/Then acceptance scenarios (minimum 2 per story).
- Each story must deliver value if implemented alone.

### Functional requirements

- Number sequentially: `FR-001`, `FR-002`, …
- Use **MUST** for mandatory behavior.
- One capability per requirement — no compound FRs.
- Mark ambiguity: `[NEEDS CLARIFICATION: specific question]`

### Success criteria

- Number sequentially: `SC-001`, `SC-002`, …
- Technology-agnostic and measurable (time, percentage, count, completion rate).
- No references to frameworks, databases, or libraries.

### Key entities

- Include when the feature involves data.
- Describe attributes and relationships — not table schemas or class names.

### Edge cases

- List boundary conditions and error scenarios explicitly.
- Cover empty states, invalid input, concurrency, permissions.

### Assumptions

- Document defaults chosen when the user did not specify.
- List external dependencies and scope boundaries.

## Anti-Patterns

- Jumping to React components before user stories exist
- Success criteria like "uses Redis" or "implements with TypeScript"
- User stories that cannot be tested independently ("requires Story 2 to work")
- Vague FRs: "System should be fast" or "good UX"
- Hiding uncertainty — always mark `[NEEDS CLARIFICATION]` instead of inventing requirements
- One-shot mega-prompts that skip clarify/plan/tasks phases

## Delivery Checklist

Before handing off a spec for implementation:

- [ ] P1 user story exists and is independently testable
- [ ] All mandatory sections present (User Scenarios, Requirements, Success Criteria)
- [ ] FRs are numbered, atomic, and use MUST
- [ ] SCs are measurable and technology-agnostic
- [ ] Edge cases documented
- [ ] Assumptions listed
- [ ] No unresolved `[NEEDS CLARIFICATION]` for P1 scope (or explicitly flagged to user)
- [ ] Spec saved to `.spec/<feature>/spec.md`

## Template

Use [spec-template.md](spec-template.md) as the starting point for every new feature spec. Copy it, fill placeholders, and delete instructional comments.

## Optional: Spec Kit CLI

If the project uses [spec-kit](https://github.com/github/spec-kit):

```bash
specify init <project> --integration cursor
```

Core commands: `/speckit.constitution`, `/speckit.specify`, `/speckit.clarify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.implement`.

This skill applies the same methodology whether or not the CLI is installed.

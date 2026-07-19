# Claude Code Workflow Automation

This document outlines the structured execution loop designed for Claude Code / AI-assisted development within NextSub to maintain strict type safety, predictable state, and rapid experimentation.

## Core Architecture Context

- **Framework:** React Native (Expo Router v3+ file-based routing)
- **State Management:** Zustand stores (`src/store/`)
- **Styling:** NativeWind / Tailwind CSS (`src/global.css`)
- **Testing:** Jest + React Native Testing Library (`src/store/__tests__/`)

## Execution Protocol

1. **Context & Requirement Alignment**
   - Ingest and parse the _specific single_ target feature file inside `src/docs/requirements/` (e.g., `05-feature-break-management.md`).
   - Isolate execution context strictly to the scope of that single feature file to ensure token efficiency and prevent scope creep.
   - If requirements are ambiguous or missing edge cases, prompt the user to update the requirement document before writing code.

2. **Type-Driven Contract**
   - Update or create the strictly-typed definition files (`src/types/`) first to establish the data contract for this feature.

3. **Test-Driven Foundation**
   - Generate automated tests in the relevant `__tests__` directory (e.g., `src/store/__tests__/`) matching the new specifications before writing functional logic.

4. **Logical Implementation & Experimentation**
   - Implement the core component logic (`src/components/`), router screen (`src/app/`), or Zustand state hooks (`src/store/`) required _only_ for this single feature.
   - Wrap new features in GrowthBook experimentation flags or track via the central analytics utility where applicable.

5. **Validation Loop**
   - Run tests iteratively (`npm run test` or `jest`) until all test suites execute green.

6. **Refinement & Refactoring**
   - Execute a secondary optimization pass focusing strictly on component render performance, hook dependency arrays, code readability, and file size reduction.

7. **Documentation & Spec Sync**
   - Automatically update corresponding inline comments, README details, and the source requirement document if any technical constraints forced a deviation from the original plan.

8. **Strict Execution Halt**
   - **MANDATORY STOP:** Halt all further execution and code generation completely. Do not proceed to any other feature file or unlisted requirement. Present the completed work to the user and await manual verification and explicit instruction before starting any new task.

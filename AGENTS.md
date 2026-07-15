# AI Development Rules

## Feature Workflow
For EVERY feature:

1. Implement the feature.
2. Run all tests.
3. Run linting.
4. Build the project.
5. Review changed files.
6. Explain what changed.
7. Wait for approval before continuing.

Never skip these steps.

## Context Management
- Work on ONE feature at a time.
- When a feature is complete, summarize:
  - What was implemented
  - Files changed
  - Outstanding issues
  - Suggested next steps
  - Save list features and current progress to CURRENT_PROG.md
- Then stop.

## Coding Standards
- Prefer modifying existing files.
- Avoid large refactors unless explicitly requested.
- Keep functions under 50 lines when possible.
- Add tests for new functionality.
- `.env` files may be read ONLY for the purpose of loading configured API keys
  (e.g. `GROQ_API_KEY`) into backend server code at startup. Never print,
  log, commit, or echo the contents of `.env` back into chat, code comments,
  or committed files. Never expose `.env` values to the frontend/browser.

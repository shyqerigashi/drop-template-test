# Testing

This project uses **Vitest** for unit and integration testing.

## Running Tests

To run all tests in the project:

```bash
pnpm test
```

This will trigger the tests in all workspace apps and packages.

### API Specific Testing

For API tests, you can run:

```bash
pnpm api test
```

If you prefer to run Vitest in watch mode while developing:

```bash
pnpm api test:watch
```

## Quality Assurance

Beyond tests, several tools are used to ensure code quality:

### Linting

Run the linter across the workspace:

```bash
pnpm lint
```

To just check without fixing:

```bash
pnpm lint:check
```

### Formatting

To format all files:

```bash
pnpm format
```

To check formatting:

```bash
pnpm format:check
```

## Tools

- **Vitest:** The primary testing framework.
- **OxLint & OxFmt:** High-performance linting and formatting tools.
- **Lefthook:** Git hooks manager used to run checks (lint, format) before commits.

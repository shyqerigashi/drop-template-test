# DROP Template

Template with **D**rizzle **R**eact SPA, **o**RPC API, and **P**ostgreSQL.

## Documentation

- [Prerequisites](./docs/common/01_Prerequisites.md)
- [Database Setup & Management](./docs/02_Database.md)
- [Testing & Quality Assurance](./docs/03_Testing.md)

## Getting Started

1.  **Install dependencies:**
    ```bash
    pnpm install
    ```
2.  **Initial local setup:**
    ```bash
    pnpm local:setup
    ```
3.  **Start development:**
    ```bash
    pnpm dev
    ```
    (Web on :3000, API on :4000)

## Quick Reference

### Database
- Start: `pnpm db:up`
- Studio: `pnpm db studio`
- Migrate: `pnpm db migrate`
- See [Database Documentation](./docs/02_Database.md) for more.

### Testing & Linting
- Test: `pnpm test`
- Lint: `pnpm lint`
- Format: `pnpm format`
- See [Testing Documentation](./docs/03_Testing.md) for more.

## Other Scripts

- **Package management:** `pnpm upgrade-interactive`, `pnpm stats`, `pnpm knip`
- **Packaging and deployment:** `pnpm clean`, `pnpm build`, `pnpm start`

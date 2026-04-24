# Database

This project uses **PostgreSQL** with **Drizzle ORM** for database management and migrations.

## Local Database Setup

The easiest way to set up the database locally is to run the project's setup script:

```bash
pnpm local:setup
```

This will automatically start the PostgreSQL container via Docker Compose and run any pending migrations.

### Manual Docker Management

If you need to manually manage the database container, use the following commands:

- **Start database:** `pnpm db:up` (Starts PostgreSQL in detached mode)
- **Stop database:** `pnpm db:down` (Stops and removes the PostgreSQL container)

The database configuration is managed via Docker Compose (`compose.yml`).

## Drizzle ORM

Drizzle ORM is used for schema definition and migrations.

### Common Commands

- **Generate migrations:** `pnpm db generate` (Creates SQL migration files based on schema changes)
- **Run migrations:** `pnpm db migrate` (Applies pending migrations to the database)
- **Reset database:** `pnpm db:reset` (Drops all tables and re-runs migrations/seeds)
- **Database Studio:** `pnpm db studio` (Opens a GUI to explore and edit your data)
- **Generate Diagram:** `pnpm db:diagram` (Generates a visual diagram of the schema)
- **Generic Drizzle Kit:** `pnpm db <command>` (Passes commands directly to `drizzle-kit`)

### Migration Files

Migrations are stored in `apps/api/resources/drizzle/migrations`. These files should be committed to version control.

## Database Tools

- **Drizzle Studio:** A powerful built-in GUI for browsing your database. Run `pnpm db studio` to access it.
- **Drizzle Kit:** The CLI tool used for managing migrations and schema changes.
- **Drizzle ORM:** The TypeScript ORM used within the application code to interact with the database.

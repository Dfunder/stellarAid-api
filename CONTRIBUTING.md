# Contributing to the Backend

First off, thanks for taking the time to contribute! :tada::+1:

The following is a set of guidelines for contributing to this project. These are mostly guidelines, not rules. Use your best judgment, and feel free to propose changes to this document in a pull request.

## Local Setup

1.  **Clone the repository:**

    ```bash
    git clone https://github.com/your-repo/stellarAid-api.git
    cd stellarAid-api
    ```

2.  **Install dependencies:**

    ```bash
    npm install
    ```

3.  **Set up your environment variables:**

    Create a `.env` file in the root of the project and add the required environment variables. You can use the `.env.example` file as a template.

    ```bash
    cp .env.example .env
    ```

4.  **Run the development server:**

    ```bash
    npm run start:dev
    ```

5.  **Enable Git hooks (Husky):**

    ```bash
    npm run prepare
    ```

    This installs the pre-commit hook that runs `lint-staged` on staged files.

## Lint, Format and Test

Run the linter (auto-fixes issues in place):

```bash
npm run lint
```

Check formatting with Prettier:

```bash
npm run format
```

The repo's `.editorconfig` (UTF-8, LF line endings, 2-space indent, final newline)
matches `.prettierrc`, so editors with EditorConfig support format files the same
way before Prettier runs.

Run non-mutating checks (used in CI / pre-commit):

```bash
npm run lint:check
npm run format:check
```

Run unit tests:

```bash
npm test
```

Run unit tests with coverage (enforces thresholds defined in `package.json`):

```bash
npm run test:cov
```

Run end-to-end tests:

```bash
npm run test:e2e
```

Build the project:

```bash
npm run build
```

Run security scans:

```bash
npm run security:check
```

## Pre-commit hooks

Pre-commit is configured with Husky + lint-staged (`.husky/pre-commit`).

- Runs ESLint (`--fix`) and Prettier (`--write`) on staged TS/JS files.
- Runs Prettier on staged JSON/Markdown/YAML files.
- Keeps checks fast by scoping to staged files only.

If hooks are not running, reinstall them with `npm run prepare`.

## Required Environment Variables

Make sure to set the following environment variables in your `.env` file:

```
DATABASE_URL=
JWT_SECRET=
JWT_REFRESH_SECRET=
REDIS_URL=
STELLAR_NETWORK=
PLATFORM_WALLET_SECRET=
SENDGRID_API_KEY=
AWS_S3_BUCKET=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
```

Values are validated at startup by `src/config/environment.ts`. `DATABASE_URL` is required when `NODE_ENV=production`. Never commit real credentials; follow [security guidelines](./docs/security.md) for handling, rotation, redaction, and CORS/CSRF requirements.

## How to Run Migrations

To run database migrations, use the following command:

```bash
npm run db:migrate
```

## How to Seed the Database

To seed the database, use the following command:

```bash
npm run db:seed
```

## Branch Naming

All branches should be named using the following convention:

- `feat/`: For new features (e.g., `feat/add-user-authentication`)
- `fix/`: For bug fixes (e.g., `fix/resolve-login-issue`)
- `chore/`: For routine tasks and maintenance (e.g., `chore/update-dependencies`)

## Pull Request Checklist

Before submitting a pull request, please ensure the following:

- [ ] Tests pass
- [ ] No lint errors
- [ ] Security checks pass
- [ ] Swagger docs updated

## Good First Issues

If you're new to the project and looking for a place to start, check out the issues tagged with `good first issue`.

## Node version

Use the Node version in [`.nvmrc`](./.nvmrc) (22, the version CI runs): `nvm use`. `package.json` requires Node 20.19 or newer.

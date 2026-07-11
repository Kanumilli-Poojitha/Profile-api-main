# Contributing to User Profile API

Thank you for your interest in contributing! This document explains the process for contributing to this project.

## Code of Conduct

Please read our [Code of Conduct](CODE_OF_CONDUCT.md) before contributing.

## How to Contribute

### Reporting Bugs

1. Check if the issue already exists in [GitHub Issues](../../issues)
2. If not, create a new issue with:
   - Clear title and description
   - Steps to reproduce
   - Expected vs. actual behavior
   - Environment details (OS, Node version, Docker version)

### Suggesting Features

1. Open a [GitHub Discussion](../../discussions) first
2. Describe the feature and its use case
3. Wait for community feedback before creating a PR

### Submitting Pull Requests

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/my-feature`
3. Write tests for your changes (minimum 80% coverage)
4. Ensure all tests pass: `npm test`
5. Ensure no lint errors: `npm run lint`
6. Commit with conventional commits: `feat: add retry configuration`
7. Push and open a PR

## Development Setup

```bash
# Clone the repo
git clone https://github.com/yourusername/user-profile-api.git
cd user-profile-api

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Start database
docker compose up mysql -d

# Run migrations
npm run prisma:migrate

# Seed database
npm run prisma:seed

# Start in development mode
npm run dev
```

## Commit Message Convention

This project follows [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation change
- `test:` Adding tests
- `refactor:` Code change without feature/fix
- `chore:` Build system or dependency update
- `perf:` Performance improvement

## Code Style

- TypeScript strict mode
- ESLint for linting
- Maximum function complexity of 10
- JSDoc comments for public APIs
- No `any` types (use `unknown` with type guards)

## Testing Guidelines

- Unit tests go in `tests/unit/`
- Integration tests go in `tests/integration/`
- Minimum 80% line coverage
- Mock Prisma client - never use real DB in unit tests
- Use `supertest` for HTTP integration tests

## Architecture Rules

- Services must never import Prisma directly
- Controllers must never contain business logic
- All errors must use `AppError` class
- All async handlers must use `asyncHandler` wrapper

## Summary

<!-- Briefly describe what this PR changes and why. -->

## Type of change

- [ ] `feat`: New feature
- [ ] `fix`: Bug fix
- [ ] `chore`: Maintenance / config / dependencies
- [ ] `docs`: Documentation update

## Checklist

- [ ] Code follows the layered architecture (`app/` → `actions.ts` → `service.ts` → `repository.ts`)
- [ ] All inputs are validated with Zod and errors use `AppError`
- [ ] Permission checks (`can()`) and tenant isolation (`organizationId`) are enforced on the server where applicable
- [ ] No secrets or `.env` values are committed
- [ ] `npm run lint`, `npm run typecheck`, and `npm run build` pass locally

# KrossCheck role-aware dashboard implementation

Prepared against the uploaded `work/krosscheck-corrections` archive (archive commit `654a1e0`).

## Included

- New authenticated `GET /dashboard/overview` API.
- Server-side active-membership and permission resolution. System-wide widgets require the global `SYSTEM_ADMIN` permission on an active System Platform membership. Tenant widgets are scoped to the active organization and platform-only permissions are excluded from tenant grants.
- Permission-aware widgets for members/organizations, exams and attempts, analytics, questions, academic records, courses, subscriptions, finance, agents, ProjectHub, feedback, and past-question moderation.
- Personal learner metrics and recent results, wallet summary, AgentProfile metrics, and ProjectHub creator metrics.
- Dashboard landing-page integration that retains the existing learner dashboard and adds workspace/persona metrics when the backend authorizes them.
- Expanded Management hub sections and the platform-only `PAST_QUESTIONS_REVIEW` permission.
- Unit tests for personal-only fallback, rejection of an invalid System Platform membership, and tenant-scoped examination metrics.

## Apply

Extract this ZIP into the root of the existing Codespace repository, preserving the folder structure and overwriting only the included files. Or run:

```bash
unzip -o KrossCheck-dashboard-implementation.zip -d /workspaces/KrossCheck-CBTApp
```

Then validate in Codespaces:

```bash
cd /workspaces/KrossCheck-CBTApp/krosscheck-cbt-backend
npx tsc --noEmit
npx jest src/dashboard/dashboard.service.spec.ts --runInBand

cd /workspaces/KrossCheck-CBTApp/krosscheck-frontend
npm run build
```

## Safety / rollout

- No Prisma schema or migration changes are included.
- No production database operation, commit, push, or deployment was performed.
- The existing permission initializer upserts system permissions and grants global permissions to the verified System Admin role on backend startup. `PAST_QUESTIONS_REVIEW` is marked platform-only, so it is not granted by tenant Owner/Admin defaults.
- Do not run `setup-platform` as a shortcut: that script also resets platform menus and rewrites the configured super-admin password.

## Validation performed here

All ten modified TypeScript/TSX files passed TypeScript transpilation syntax checks. A full backend typecheck, Jest run, and Next.js production build could not be run in this environment because the uploaded archive does not include the backend/frontend dependency installations. Run the validation commands above in the Codespace before committing or deploying.

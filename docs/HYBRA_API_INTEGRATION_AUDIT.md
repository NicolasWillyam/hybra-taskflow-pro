# HYBRA API Integration Audit

**Inspection date:** 2026-12-19  
**Contract sources:** Backend controllers, DTOs, use cases, entities, repositories, live Swagger at `http://localhost:3106/docs-json`, and the existing audits in `backend/docs/` and `frontend/docs/`. Phase 5 ran the API against an isolated PostgreSQL database; see [HYBRA_E2E_TEST_REPORT.md](HYBRA_E2E_TEST_REPORT.md).

## Authenticated access and ownership

Backend routes use bearer authentication and authorization guards. Workspace list and detail are user-scoped by membership. Project listing is scoped to the authenticated user's memberships. Issue and board child operations resolve their Project and Workspace ownership on the server. Frontend checks only shape the experience and do not replace backend authorization.

Existing backend security documentation states that Project access requires both Workspace and Project membership, and child resources resolve Issue/Board/Sprint to Project to Workspace. `projects.workspace_id` remains nullable for legacy records with no reviewed ownership mapping; new API-created Projects require Workspace ownership.

## Verified source routes relevant to current frontend

| Operation | Endpoint | Contract observed in source | Frontend use |
|---|---|---|---|
| List projects | `GET /api/v1/projects?offset=&limit=&search=` | Authenticated; project repository returns paginated items and total; user-scoped membership listing | Existing Projects directory and updated Your work project cards |
| Current user | `GET /api/v1/users/me` | Authenticated user DTO with `id` | Existing auth repository; Your work uses authenticated user ID |
| Current user profile | `GET/PATCH /api/v1/users/:id/profile`, `GET /api/v1/users/me` | Authenticated; backend applies self/privileged-user authorization. Missing profile reads return 404; authorized PATCH creates a missing profile and persists the DTO fields. | Auth repository enriches the user with its profile; settings load both endpoints and save only supported fields. Isolated API verification observed 404 → PATCH 200 → reread 200 with persisted display name. Browser interaction remains unverified. |
| List project issues | `GET /api/v1/projects/:projectId/issues?offset=&limit=&assigneeId=&sort=&direction=` | `ListIssuesDto` transforms integer pagination, supports assignee and sort filters; response is `{ items, total }`; issue entity exposes `issueKey`, `summary`, `statusCategory`, and `assigneeId` | Updated Your work assigned-issue tab |
| Get Project | `GET /api/v1/projects/:projectId` | Authenticated; backend checks Project and Workspace membership; response includes `workspaceId` | Project route gate verifies active Workspace membership and selects that Workspace context |
| List Project statuses | `GET /api/v1/projects/:projectId/issue-statuses` | Authenticated; checks Project membership; ensures defaults and returns persisted status IDs, categories, order, and initial/final flags | Board columns are mapped by status ID |
| List project boards | `GET /api/v1/projects/:projectId/boards` | Authenticated; Project membership is checked | Board route selects the default Board or first Board |
| Create project board | `POST /api/v1/projects/:projectId/boards` | Requires Board create permission and Project admin authorization; DTO uses `name`, `type`, optional description/isDefault | Explicit Create Kanban Board action when no Board exists |
| List/create board columns | `GET /api/v1/boards/:boardId/columns`, `POST /api/v1/boards/:boardId/columns` | Authenticated; membership for reads and Project admin for changes; each column maps a Project status ID | Board route loads columns and supports explicit setup/mapping |
| Create Issues | `POST /api/v1/projects/:projectId/issues` | Authenticated; Project authorization; DTO accepts `summary`, optional description and status ID | Board dialog creates persisted Issues |
| Issue priority options | `GET /api/v1/projects/:projectId/issue-priorities` | Authenticated; checks Project membership, ensures defaults, and returns persisted priority records with ID, name, level, color, and position | Project Board loads actual Project priorities and presents them in the Issue editor. New UI wiring still needs live API and browser verification. |
| Update Issue details | `PATCH /api/v1/issues/:issueId`, `GET /api/v1/issues/:issueId` | Authenticated; backend resolves the Issue's Project and checks edit membership; update DTO supports summary, nullable description, `priorityId`, and other supported Issue fields. A changed priority must belong to the same Project. | Project Board details dialog edits summary/description/priority and applies the PATCH response. Isolated API PATCH/GET persistence check passed for summary and restoration; priority UI and browser verification remain pending. |
| Transition Issues | `POST /api/v1/issues/:issueId/transition` | Authenticated; Issue is resolved through Project and Workspace; DTO requires status ID | Board status selector persists transitions |

## Wider backend capabilities from source and existing audit

Backend controllers include Workspace and Project CRUD/member operations; Board and column/filter operations; Issue CRUD, transitions, comments, labels, links, and worklogs; Issue configuration; and Sprint planning/lifecycle operations. Existing `backend/docs/BACKEND_API_INTEGRATION_AUDIT.md` records additional prior Swagger and isolated E2E evidence, but generic response schemas and incomplete DTO coverage remain noted there.

## Frontend integration findings

- Shared `HttpClient` adds the bearer token and performs refresh through the existing auth interceptor.
- The Project repository calls the real `/projects` list and detail routes.
- Your work now uses `GET /projects` and paginated `GET /projects/:projectId/issues` calls through the shared client; no success is fabricated if a request fails.
- The Your work API limits each request to 100 items and follows `total`/offset for projects and assigned issues.
- The Project Board route now uses the shared client for Board, column, status, and Issue reads; explicit Board/column creation; Issue creation; and Issue transitions. The Board creation and column setup operations are sequential backend mutations rather than a transaction, so partial setup is reported and refreshable.
- The Project route gate only renders its children after `GET /projects/:projectId` returns a workspace ID that matches an active Workspace from the authenticated membership list. Legacy Projects without a reviewed Workspace mapping remain blocked.
- The generic `HttpTaskRepository` still calls `/tasks` routes absent from the verified Issue controller and has a local-storage sample fallback; it remains a blocker for old Task-based screens, but the Project Board route no longer uses it.
- The Board editor now integrates summary, description, and priority. Assignee selection is blocked because no Project-member listing endpoint exists; Workspace member listing includes users who may not be Project members, and the Issue update use case rejects non-Project members. Comments, labels, worklogs, sprint planning, drag reordering, and board selection among multiple Boards remain unintegrated.
- Activity history, recently viewed, and starred/saved-item endpoints were not found in inspected backend controllers; the Your work page now labels these capabilities unavailable instead of showing fabricated records.

## Verification limits

Phase 5 verified live API behavior and direct database persistence in a new isolated database. Authenticated login, Workspace and Project creation, Board setup, Issue lifecycle, collaboration records, Sprint lifecycle, and cross-workspace authorization are covered in the E2E report. The frontend server already occupied port 3000 and returned the Project route, but no browser automation was available; frontend interactions, token refresh in-browser, and refresh-after-mutation remain unverified. API E2E verification does not by itself verify that every frontend route is wired to those endpoints.

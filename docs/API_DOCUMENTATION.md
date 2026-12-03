# HireSphere API reference

Base URL for local development: `http://localhost:5000`. All endpoints are mounted under `/api`. Unless an endpoint says otherwise, responses are JSON and protected endpoints require `Authorization: Bearer <JWT>`.

## Access rules

The role names in the table are the `User.role` values: `candidate`, `recruiter`, and `admin`. `protect` verifies the JWT and reloads the active account. `allowRoles(...)` rejects roles not listed on that route. Ownership is also checked in controllers for company/job/application/interview data. Frontend route guards are for navigation; server middleware and controller checks enforce access.

| Module        | Method and path                        | Access                      | Purpose                                                                               |
| ------------- | -------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------- |
| Health        | `GET /api/health`                      | Public                      | API liveness response                                                                 |
| Auth          | `POST /api/auth/register`              | Public                      | Register candidate or recruiter                                                       |
| Auth          | `POST /api/auth/login`                 | Public                      | Verify password and return JWT/user                                                   |
| Auth          | `GET /api/auth/me`                     | Signed in                   | Return current account                                                                |
| Auth          | `POST /api/auth/forgot-password`       | Public                      | Start password reset; development response includes reset token                       |
| Auth          | `POST /api/auth/reset-password/:token` | Public                      | Consume valid one-time token and change password                                      |
| Users         | `GET /api/users/profile`               | Candidate                   | Read own candidate profile                                                            |
| Users         | `GET /api/users/profile/:id`           | Recruiter or admin          | Read a candidate profile subject to controller checks                                 |
| Users         | `PUT /api/users/profile`               | Candidate                   | Create/update own profile fields                                                      |
| Users         | `POST /api/users/avatar`               | Signed in                   | Upload the caller's avatar image                                                      |
| Users         | `POST /api/users/resume`               | Candidate                   | Upload own PDF resume                                                                 |
| Files         | `GET /api/files/resume/:filename`      | Candidate, recruiter, admin | Checks access, then streams a legacy PDF or returns a five-minute Supabase signed URL |
| Companies     | `GET /api/companies`                   | Public                      | List approved companies                                                               |
| Companies     | `POST /api/companies`                  | Recruiter                   | Create a company profile (starts pending) and optional logo                           |
| Companies     | `GET /api/companies/mine`              | Recruiter                   | Read own company profile                                                              |
| Companies     | `PUT /api/companies/mine`              | Recruiter                   | Update own company profile                                                            |
| Companies     | `PATCH /api/companies/:id/review`      | Admin                       | Approve or reject a company                                                           |
| Jobs          | `GET /api/jobs`                        | Public                      | Search/filter approved-company active jobs                                            |
| Jobs          | `GET /api/jobs/:id`                    | Public                      | Read a job and increment its view count                                               |
| Jobs          | `GET /api/jobs/mine`                   | Recruiter                   | List own jobs with applicant counts                                                   |
| Jobs          | `GET /api/jobs/stats`                  | Recruiter                   | Read recruiter job/application summary                                                |
| Jobs          | `POST /api/jobs`                       | Recruiter                   | Submit an opening for review                                                          |
| Jobs          | `PUT /api/jobs/:id`                    | Recruiter                   | Edit an owned opening                                                                 |
| Jobs          | `DELETE /api/jobs/:id`                 | Recruiter                   | Delete/close an owned opening (controller behavior applies)                           |
| Jobs          | `PATCH /api/jobs/:id/review`           | Admin                       | Approve, reject, or moderate a job                                                    |
| Applications  | `POST /api/applications/:jobId/apply`  | Candidate                   | Apply with saved or uploaded PDF resume                                               |
| Applications  | `GET /api/applications/my`             | Candidate                   | List own applications and status history                                              |
| Applications  | `GET /api/applications/job/:jobId`     | Recruiter or admin          | List applicants for an authorized job; supports status/skill/experience query filters |
| Applications  | `PATCH /api/applications/:id/status`   | Recruiter or admin          | Update an application status/notes after ownership checks                             |
| Saved jobs    | `GET /api/applications/saved`          | Candidate                   | List own saved jobs                                                                   |
| Saved jobs    | `POST /api/applications/saved/:jobId`  | Candidate                   | Toggle a job in/out of saved list                                                     |
| Interviews    | `GET /api/interviews/my`               | Signed in                   | List interviews visible to current candidate/recruiter/admin                          |
| Interviews    | `POST /api/interviews`                 | Recruiter or admin          | Schedule interview for authorized application                                         |
| Interviews    | `PUT /api/interviews/:id`              | Recruiter or admin          | Update/reschedule/cancel an authorized interview                                      |
| Feedback      | `POST /api/feedback`                   | Recruiter or admin          | Create or update the interview's score and comments                                   |
| Feedback      | `GET /api/feedback/:id`                | Candidate, recruiter, admin | Read interview feedback when related to the caller                                    |
| Notifications | `GET /api/notifications`               | Signed in                   | List caller's notifications                                                           |
| Notifications | `PATCH /api/notifications/:id/read`    | Signed in                   | Mark caller's notification read                                                       |
| Notifications | `PATCH /api/notifications/read-all`    | Signed in                   | Mark caller's notifications read                                                      |
| Reports       | `POST /api/reports`                    | Candidate or recruiter      | Report a job or user                                                                  |
| Reports       | `GET /api/reports`                     | Admin                       | List reports for moderation                                                           |
| Reports       | `PATCH /api/reports/:id`               | Admin                       | Update report moderation status                                                       |
| Admin         | `GET /api/admin/dashboard`             | Admin                       | Dashboard counts and recruitment summaries                                            |
| Admin         | `GET /api/admin/users`                 | Admin                       | Search/list accounts                                                                  |
| Admin         | `PATCH /api/admin/users/:id/status`    | Admin                       | Activate/deactivate an account                                                        |
| Admin         | `GET /api/admin/companies`             | Admin                       | List company profiles for review                                                      |
| Admin         | `GET /api/admin/jobs`                  | Admin                       | List job postings for review                                                          |
| Admin         | `GET /api/admin/activity`              | Admin                       | Read activity log records                                                             |

## Request and response notes

- Registration/login and most JSON mutations use `Content-Type: application/json`.
- Upload endpoints use `multipart/form-data`; the file fields are `avatar`, `resume`, or `logo` as indicated by the route.
- Most controllers return `{ "success": true, ... }`. Errors return a non-2xx status and `{ "success": false, "message": "..." }`.
- Job and application query filters are read from URL parameters. See `jobController.listJobs` and `applicationController.forJob` for the exact accepted names and pagination behavior.
- Application statuses are `Applied`, `Under Review`, `Shortlisted`, `Interview Scheduled`, `Selected`, and `Rejected`.
- Company states are `pending`, `approved`, `rejected`; job states are `pending`, `active`, `closed`, `rejected`.
- This document summarizes route access. Controller-level ownership rules and required fields are authoritative; inspect the paired route/controller for implementation details.

## Source map

Routes are in `backend/routes/`; matching request logic is in `backend/controllers/`. Mongoose document shapes and schema validation are in `backend/models/`. The frontend calls these APIs from `frontend/src/pages/` using the base URL in `frontend/src/config/api.js`.

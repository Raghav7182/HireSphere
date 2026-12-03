# HireSphere project documentation

## 1. What the application does

HireSphere is a recruitment and applicant tracking system. It connects candidates who are looking for work, recruiters who post openings, and administrators who moderate content and user accounts.

| Role      | Main tasks                                                                                                                            |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Candidate | Browse approved openings, save jobs, apply with a resume, follow application status, and view interview information/feedback          |
| Recruiter | Maintain a company profile, submit job openings, review applications for owned jobs, update candidate status, and schedule interviews |
| Admin     | Approve/reject companies and jobs, activate/deactivate users, review reports, and inspect dashboard/activity information              |

Registration supports candidates and recruiters. The backend rejects `admin` as a self-selected registration role. Admins are provisioned by an authorized database/project owner.

## 2. Technologies and why they are here

- **React** builds the interface from functional components. `useState` stores page/form state and `useEffect` loads data when a page is entered or its filters change.
- **Vite** serves the frontend in development and bundles it for production.
- **React Router** maps paths such as `/jobs`, `/candidate`, `/recruiter`, and `/admin` to page components.
- **Redux Toolkit** shares authentication, jobs, applications, companies, and notification state between pages. Individual screens also use local React state for their own forms and dialogs.
- **Express** exposes JSON and file routes from the backend.
- **Mongoose and MongoDB** store users and recruitment records. Mongoose schemas describe fields, references, enums, and validation; indexes enforce important uniqueness constraints.
- **JWT (`jsonwebtoken`)** provides a signed bearer token after login. `bcryptjs` hashes passwords and verifies login attempts.
- **Multer** handles avatar, logo, and resume uploads with the limits defined in `backend/middleware/uploadMiddleware.js`.
- **Prettier** formats the maintained JavaScript, JSX, CSS, HTML and Markdown files. `npm run format:check` checks them without writing.

No extra state framework or validation library has been added; request logic follows the existing page → route → controller → Mongoose model structure.

## 3. Folder map

```text
backend/
  config/index.js              Loads the small set of backend environment settings
  controllers/                 Auth, company, job, application, interview, admin, etc. request logic
  middleware/authMiddleware.js Verifies JWT and checks allowed roles
  middleware/uploadMiddleware.js Stores uploads and validates upload limits/types
  models/                      Mongoose schemas for each MongoDB collection
  routes/                      HTTP methods, paths and middleware chains
  uploads/                     Legacy local uploads; new files use Supabase Storage
  server.js                    Express middleware, route mounts and database startup
frontend/src/
  App.jsx                      React Router route declarations
  components/                  Shared Shell and ProtectedRoute
  config/api.js                One frontend API origin and asset URL helper
  pages/                       Screens and page-level data loading/actions
  redux/                       Store and feature slices
  styles/                      Global and page stylesheets
  main.jsx                     React entry, Redux Provider and BrowserRouter
docs/
  API_DOCUMENTATION.md         Endpoint and role reference
  DATA_FLOW.md                 Request, auth and business workflow diagrams
```

## 4. Application startup

1. `frontend/src/main.jsx` creates the React root, wraps the app in Redux `Provider` and `BrowserRouter`, then renders `App`.
2. `App.jsx` declares routes. `Shell` supplies the shared navigation/layout for app pages. `ProtectedRoute` reads the current user from Redux: if absent, it redirects to login; if a route declares roles and the user's role is not included, it redirects to that role's home path.
3. The root `npm run dev` script starts backend and frontend through `concurrently`. The backend loads `backend/.env` through `backend/config/index.js`, connects to MongoDB, and only starts listening when the connection succeeds. Vite uses its default port; Express listens on `PORT` (default 5000).
4. The frontend uses `VITE_API_BASE_URL` for calls. It defaults to `http://localhost:5000`; set it in Vercel before the frontend build to point to the deployed backend.

## 5. Authentication and authorization

### Login

1. `AuthPage.jsx` sends the email and password to `POST /api/auth/login`.
2. `authController.login` normalizes the email, loads the account including its password hash, checks the password with `bcrypt.compare`, and rejects deactivated accounts.
3. On success it records a `Logged in` activity row and signs a JWT containing the user's database ID and role. The response includes the token and public account fields (not the password).
4. The frontend saves authentication state in Redux and browser local storage. Role-based navigation uses the returned user role to go to the relevant dashboard.
5. Protected API calls send `Authorization: Bearer <token>`. `protect` verifies the token using `JWT_SECRET`, loads the account from MongoDB and checks active status. `allowRoles(...)` then checks the current database user's role.

The frontend route guard is a navigation aid and can be bypassed by editing browser code. Authorization is enforced by the backend middleware plus controller ownership checks. A role included in a JWT is not used alone to grant server access: `protect` reloads the active account.

### Route examples

- `/candidate` is only for a signed-in candidate; `/recruiter` only for a recruiter; `/admin` and `/admin/...` only for an admin.
- `/profile`, `/applications`, `/interviews`, and `/notifications` are inside the signed-in route group. Their API routes still enforce the caller's role/ownership.
- The project provides candidate profile endpoints. Recruiter company information is maintained through the company controls in `JobsPage` and `/api/companies/mine`; there is no separate recruiter profile schema/page.
- Public jobs/company browsing and login/register/reset pages do not require a session.

## 6. Core workflows

### Company and job approval

1. A recruiter creates a company profile. It belongs to that recruiter and starts `pending`.
2. An admin reviews it with `PATCH /api/companies/:id/review` and sets `approved` or `rejected`.
3. A recruiter with an approved company submits a job. Jobs start pending and require admin review before public listing.
4. Public job search filters to active jobs belonging to approved companies. Recruiters may edit/manage their own jobs, subject to controller rules.

### Candidate application

1. The job page fetches public openings and supports search/filtering.
2. Candidates may save a job or apply. Application requires a PDF resume either already on the candidate profile or uploaded with the request.
3. The backend checks the job state/deadline and prevents a second application for the same candidate/job. The compound unique index `{ job, candidate }` provides a database-level duplicate guard.
4. Application records retain current status plus a list of status changes (`statusHistory`, actor, timestamp). Recruiter changes can notify the candidate.
5. Recruiters can inspect applicants for jobs they own and apply status/skill/experience filters. The server checks job ownership before returning or changing candidate application data.

### Interviews and scorecard

The recruiter schedules interviews for an application on an owned job. The server validates date/time and meeting details, updates application status, and creates a candidate notification. An interview currently has one feedback record. The feedback schema limits five category scores to a combined maximum of 100; a Mongoose save hook calculates the total. The recruiter/admin can create or update feedback; the candidate, owning recruiter, or admin can read it, after relationship checks.

### Admin moderation and reporting

Admins can see dashboard aggregates, search users, deactivate/reactivate users, inspect companies and jobs, review reports and read activity records. Candidates and recruiters can submit reports for jobs/users; only admins can list/review them. Admin routes use route-level `protect` and `allowRoles('admin')`.

### Activity logging

The `ActivityLog` model contains an optional actor and related entity plus action and timestamps. Current events include successful login, company registration, job creation, and job application. The admin activity page displays stored records. This is not yet a complete audit trail of every create/edit/delete action.

### Password reset

Forgot-password generates a random token and stores a hash plus expiration time. Reset validates the token and expiry, hashes the new password and clears reset values. For development, the response contains the raw token so it can be tested. The project does not currently send a reset email.

### Files

Multer checks the allowed file MIME type, extension, and size, then holds the upload in memory for the request. The backend sends profile photos to the public `profile-photos` bucket, company logos to the public `company-logos` bucket, and PDF resumes to the private `resumes` bucket. MongoDB stores URL/reference strings in the existing `User.avatar`, `Company.logo`, `CandidateProfile.resume`, and `Application.resume` fields; file bytes stay in Supabase. Private resume requests still go through the authenticated backend route, which checks whether the candidate owns the profile/application, the recruiter owns the job tied to the application, or the requester is an admin. Only after that check does the backend create a five-minute signed URL. Replacing photos/logos removes the old Supabase object after saving the new reference. A replaced resume is kept when an application still refers to it.

## 7. Main MongoDB models

| Model               | Role in the application                                            | Important relationship/rule                                                                    |
| ------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| `User`              | Account identity, email, password hash, role, active status        | Email is unique; roles are candidate/recruiter/admin; password is excluded from normal queries |
| `CandidateProfile`  | Candidate contact, skills, education, experience, projects, resume | One profile per user                                                                           |
| `Company`           | Recruiter employer details and approval status                     | Linked to owning recruiter                                                                     |
| `Job`               | Opening details, salary, location, status                          | Linked to company and recruiter                                                                |
| `Application`       | Candidate's application, resume, status/history, recruiter notes   | Unique candidate/job pair                                                                      |
| `SavedJob`          | Candidate's saved opening                                          | Unique user/job pair                                                                           |
| `Interview`         | Scheduled interview for an application                             | Includes interviewer, time, type, round and state                                              |
| `InterviewFeedback` | Scores and comments for an interview                               | Unique interview; one feedback record is updated on later submission                           |
| `Notification`      | In-app message/read state                                          | Belongs to one user                                                                            |
| `Report`            | Job/user moderation request                                        | Admin review state                                                                             |
| `ActivityLog`       | Timestamped action/actor/entity record                             | Admin-readable; currently login events are recorded                                            |

## 8. Environment and safe local setup

For local development, copy `backend/.env.example` to `backend/.env`. For Render, set the same variables in the service's environment settings. The main variables are:

- `MONGODB_URI`: local MongoDB or Atlas connection string. The legacy `MONGO_URI` is still accepted.
- `JWT_SECRET`: private, unpredictable signing secret; do not use the sample value.
- `SUPABASE_URL` and `SUPABASE_SECRET_KEY`: backend-only Supabase project URL and secret key for Storage. Do not expose the secret key through a `VITE_` variable or commit it.
- `NODE_ENV`: use `development` locally and `production` on Render. Production mode prevents reset tokens from being returned in the API response.
- `PORT`: backend port (Render may provide this automatically).
- `CLIENT_URL`: frontend origin allowed by the backend CORS setting.
- `JWT_EXPIRES_IN`: optional JWT lifetime; defaults to 7 days.
- `DNS_SERVERS`: optional comma-separated resolvers for Atlas SRV lookup; leave unset if the system resolver works.

For local development, copy `frontend/.env.example` to `frontend/.env`. In Vercel, set `VITE_API_BASE_URL` to the Render backend URL before building. `.env` is ignored by Git; `.env.example` files are safe templates.

## 9. Formatting and build

- `npm run format` applies the shared Prettier config to the maintained source and Markdown documentation.
- `npm run format:check` checks formatting without writing.
- `npm run build` runs the frontend production bundler.

There is no automated backend test suite configured in the project. API behavior should be exercised with a development database and role-appropriate accounts before a demonstration.

## 10. Viva explanations

**Why use JWT?** After the login succeeds, the client can present a signed token on later API requests rather than resending the password. The backend verifies signature/expiry and reloads the account.

**Why have both ProtectedRoute and backend middleware?** `ProtectedRoute` improves navigation and hides role-inappropriate pages in normal UI use. Browser code is controlled by the user, so Express must independently verify authentication, role, and ownership.

**How is a duplicate application avoided?** The controller can return a helpful duplicate message, while a MongoDB unique index on `(job, candidate)` handles concurrent requests safely.

**What does Mongoose provide?** It maps JavaScript objects to MongoDB documents and applies schema rules, defaults, enum/range checks, references, timestamps, hooks, and indexes.

**Why Redux plus component state?** Authentication and cross-page collections are shared in Redux. A particular form's values, modal state, loading flags, and local filters remain in the page component where they are used.

**How do protected API calls identify a role?** The client sends a bearer token. `protect` verifies it and reloads the current MongoDB user. `allowRoles` checks that user's role; ownership checks ensure a recruiter only accesses their own job/application/interview.

## 11. Remaining limitations before production

- Password reset email delivery is not implemented.
- Notifications are fetched from MongoDB; real-time delivery is not implemented.
- Old local upload records are not automatically migrated; their files must still exist on the old server or be uploaded separately to Supabase.
- Activity logging captures selected events (login, company registration, job creation, and applying), not every sensitive change.
- One interview supports one feedback scorecard; multiple interviewers would need a schema/index/UI change.
- No automated test suite or production deployment configuration is included.
- Before public deployment, add request rate limiting, comprehensive input validation, upload content-signature checks, production logging/monitoring and backups.

For the endpoint-by-endpoint access list, see [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md). For diagrams of the request and data workflows, see [docs/DATA_FLOW.md](docs/DATA_FLOW.md).

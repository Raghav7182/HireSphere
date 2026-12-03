# HireSphere data flow

This document follows the existing React + Redux Toolkit, Express, Mongoose and MongoDB implementation. Page components make `fetch()` calls; the backend routes invoke middleware and controllers; controllers read/write Mongoose models and return JSON.

## Application startup and route rendering

```mermaid
flowchart LR
  Browser[Browser] --> Main[main.jsx: React, Redux Provider, Router]
  Main --> App[App.jsx: React Router]
  App --> Shell[Shell: shared navigation and layout]
  App --> Guard[ProtectedRoute: signed-in and role check]
  Guard --> Pages[Candidate, recruiter, admin and shared pages]
  Pages --> Redux[Redux Toolkit slices for shared state]
  Pages --> Api[fetch using VITE_API_BASE_URL]
  Api --> Server[Express server]
  Server --> Routes[Route modules]
  Routes --> Auth[protect and allowRoles middleware]
  Auth --> Controllers[Controllers and ownership checks]
  Controllers --> Models[Mongoose models]
  Models --> Mongo[(MongoDB)]
  Controllers --> Api
```

`ProtectedRoute` provides user-facing route navigation behavior. It reads auth state from Redux/local storage and redirects when no user is signed in or the role does not match. This is not the security boundary: backend requests independently verify the token and role.

## Login and authenticated request

```mermaid
sequenceDiagram
  actor User
  participant Page as AuthPage.jsx
  participant API as Express auth routes
  participant Controller as authController
  participant DB as MongoDB User
  participant Store as Redux auth slice
  User->>Page: Submit email and password
  Page->>API: POST /api/auth/login
  API->>Controller: Validate request
  Controller->>DB: Find account and compare bcrypt hash
  DB-->>Controller: User and stored password hash
  Controller->>Controller: Sign JWT; record login activity
  Controller-->>Page: JWT and safe user fields
  Page->>Store: Save auth user/token
  Store-->>Page: User role and signed-in state
  Page->>User: Navigate to role dashboard
  User->>API: Later request with Bearer JWT
  API->>DB: protect verifies token and loads active account
  API->>API: allowRoles/ownership check where configured
  API-->>User: Authorized JSON response or 401/403
```

The token is signed with `JWT_SECRET` and expires according to `JWT_EXPIRES_IN`. The backend reloads the current user for protected calls, so the stored role and active state in MongoDB determine authorization. The UI does not decode a token to safely grant permissions.

## Candidate recruitment journey

1. `JobsPage` requests public openings. The job controller returns active jobs whose linked company is approved, applying search and filters.
2. A signed-in candidate can save a job. The `SavedJob` collection has a unique `(user, job)` index so the same job cannot be saved twice.
3. Applying posts multipart form data to `/api/applications/:jobId/apply`. The controller checks the job, deadline and candidate's resume, then creates an `Application` with initial status and history. A unique `(job, candidate)` index prevents duplicate applications even if requests race.
4. Candidate application pages read `/api/applications/my`. Recruiter status changes append a timestamped history entry and can create a notification for the candidate.
5. Interview list and feedback endpoints verify the caller is the candidate on the application, the recruiter owning its job, or an admin before returning data.

```mermaid
flowchart TD
  Candidate[Candidate] --> Jobs[Search active approved-company jobs]
  Jobs --> Save[Optional save: SavedJob]
  Jobs --> Apply[Apply with profile or uploaded resume]
  Apply --> Application[Application + status history]
  Application --> Recruiter[Recruiter reviews applicant]
  Recruiter --> Status[Status update and candidate notification]
  Recruiter --> Interview[Schedule interview]
  Interview --> Feedback[Record interview score and comments]
  Candidate --> Track[Track application, interview and permitted feedback]
```

## Recruiter/company journey

1. A recruiter creates or edits one company record owned by their account. A new company begins with `verificationStatus: pending`.
2. An admin approves/rejects that company. Public company/job browsing exposes approved companies; the job controller also requires an approved company before making a job public.
3. A recruiter creates a job. The backend associates the current recruiter and their company and requires company approval; a submitted job requires admin approval before appearing publicly.
4. The recruiter views jobs they own and associated applicants. Controllers check recruiter ownership before listing applications, changing status, or scheduling/updating interviews.

## Admin and moderation journey

The admin pages call protected `/api/admin/*`, company/job review, and report routes. The route-level role check requires `admin`; the controller validates allowed state changes. Dashboard summaries aggregate stored users, companies, jobs, applications, status totals and recent months. Activity entries are records in `ActivityLog`; current code records successful logins, company registration, job creation, and job applications. Admin account provisioning is not exposed as public registration.

## Upload and file access flow

Avatar, logo and resume uploads use Multer memory storage, which checks type/extension/size and passes the file buffer to the backend controller. The controller uploads it to the Supabase `profile-photos`, `company-logos`, or `resumes` bucket. MongoDB stores a URL/reference string, never the file bytes. Photo and logo buckets are public for display. The resume bucket is private: the frontend calls `GET /api/files/resume/:filename` with its bearer token, the backend checks candidate/application or recruiter/job ownership (or admin role), and only then creates a five-minute signed URL. The frontend opens that temporary URL. Old local file references are retained for compatibility when those files still exist, but they are not automatically copied into Supabase.

## Password reset flow

The forgot-password controller creates a random one-time token, stores only its hash and expiry, and provides a reset response. Reset hashes the submitted token for lookup, checks expiry, hashes the new password with bcrypt, then clears the reset fields. Development supports inspecting the reset token in the response; actual email delivery is not implemented.

## Main relationships

| Record              | References                            | Reason                                          |
| ------------------- | ------------------------------------- | ----------------------------------------------- |
| `CandidateProfile`  | one `User`                            | Candidate detail fields and resume path         |
| `Company`           | recruiter `User`                      | Employer identity and approval                  |
| `Job`               | `Company`, recruiter `User`           | Opening ownership and visibility                |
| `Application`       | candidate `User`, `Job`               | Candidate's application and status history      |
| `SavedJob`          | user, `Job`                           | Candidate's saved openings                      |
| `Interview`         | `Application`, interviewer `User`     | Scheduled discussion attached to an application |
| `InterviewFeedback` | one `Interview`, interviewer `User`   | Current score/comments for an interview         |
| `Notification`      | recipient `User`                      | Readable in-app updates                         |
| `Report`            | reporter `User`, target ID/type       | Admin moderation queue                          |
| `ActivityLog`       | actor `User`, optional entity type/ID | Admin-visible activity history                  |

Feedback currently has a unique interview reference, so one interview has one feedback record; a later submission updates that record. Multi-interviewer scorecards would require a deliberate schema/index and UI change.

# HireSphere

HireSphere is a recruitment and applicant tracking application. Candidates find jobs and manage applications; recruiters maintain company details, post openings, review applicants and schedule interviews; administrators moderate users, companies, jobs and reports.

## Run On Anywhere 
https://hire-sphere-xi.vercel.app/jobs

## Run locally

### Requirements

- Node.js and npm
- A MongoDB database (local MongoDB or MongoDB Atlas)

### Setup

1. Install root dependencies with `npm install`.
2. Install the app dependencies with `npm --prefix backend install` and `npm --prefix frontend install`.
3. Copy `backend/.env.example` to `backend/.env`. Set `MONGODB_URI`, a private, long `JWT_SECRET`, `SUPABASE_URL`, and `SUPABASE_SECRET_KEY`. The backend also accepts the older `MONGO_URI` key.
4. Copy `frontend/.env.example` to `frontend/.env` only if you need to change the API URL or frontend port. The defaults are for local development.
5. Start MongoDB and run `npm run dev` from this directory.
6. Open the Vite address printed by the client process (normally `http://localhost:5173`). The API runs on port `5000` by default; check `http://localhost:5000/api/health` to see whether it is running.

Never commit `.env` files or share Atlas credentials or JWT secrets. In Atlas, also allow the development machine's IP address and use a database user with the required permissions. `DNS_SERVERS` is an optional comma-separated DNS override for systems that cannot resolve Atlas SRV records with their default DNS resolver.

## User roles

- **Candidate:** searches approved openings, saves jobs, applies with a resume, follows status history and views interviews/feedback.
- **Recruiter:** creates and maintains a company profile, submits jobs for approval, reviews applications and manages interviews for owned jobs.
- **Admin:** reviews company/job listings, manages user activation, reviews reports and views dashboard/activity data.

Public registration creates candidate or recruiter accounts. Admin access is intentionally not self-service; an authorized project owner must provision an admin account securely.

## Useful commands

| Command                | Purpose                                                          |
| ---------------------- | ---------------------------------------------------------------- |
| `npm run dev`          | Run the backend and Vite frontend together                       |
| `npm run build`        | Build the frontend for production                                |
| `npm run format`       | Format maintained source and project documentation with Prettier |
| `npm run format:check` | Check formatting without changing files                          |

## Project guide

- [DOCUMENTATION.md](DOCUMENTATION.md) explains the architecture, main workflows, collections, and viva concepts.
- [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) lists API paths and their access roles.
- [docs/DATA_FLOW.md](docs/DATA_FLOW.md) traces the major user and data flows.

## Configuration

Backend settings live in Render's environment settings or local `backend/.env`; `backend/config/index.js` loads them. Use `backend/.env.example` as the local template. Add `SUPABASE_URL` and `SUPABASE_SECRET_KEY` to the backend environment for uploads. Keep the Supabase secret key on Render/backend only. Frontend settings live in Vercel's environment settings or local `frontend/.env`; see `frontend/.env.example`. Set `API_BASE_URL` to the deployed backend origin when building the frontend. For local development it defaults to `http://localhost:5000`. Set backend `CLIENT_URL` to the frontend origin so browser requests are allowed; `PORT` sets the backend port.

Password reset generates a one-time expiring token. Development responses expose the token for local testing. Email delivery is not implemented, so production password reset needs a mail delivery integration before it can send users a reset link.

## Project structure

```text
backend/
  config/       Environment loading and shared configuration
  controllers/  Request handling and database operations
  middleware/   JWT authorization and file upload handling
  models/       Mongoose schemas and collection rules
  routes/       HTTP endpoint definitions
  uploads/      Legacy local uploads (new uploads use Supabase Storage)
  server.js     Express setup and MongoDB connection
frontend/src/
  components/   Shared shell and route protection
  config/       Frontend API base URL
  pages/        App screens and page-level request/state logic
  redux/        Shared Redux Toolkit state
  styles/       Application styles
  App.jsx       React Router route tree
```

## Known scope

This is a local/student project baseline, not a production deployment. Password reset email sending, real-time notifications, automated tests, and multi-interviewer feedback are not implemented. Existing local upload references are not automatically migrated to Supabase. Review [DOCUMENTATION.md](DOCUMENTATION.md) for implementation details and limitations.

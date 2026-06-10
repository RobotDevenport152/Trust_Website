# Trust Platform — Frontend

React frontend for Portfolio 4 (Business Analysis) and Portfolio 6 (Project Management).

## Tech Stack
- React 18 + Vite 6
- No CSS framework — custom design system using CSS variables
- Fetch API for backend calls (no Axios)
- Zero runtime dependencies beyond React

## Prerequisites
- Node.js 18+
- Portfolio 4 backend running (`uvicorn src.main:app --port 8000`)
- Portfolio 6 backend running (`uvicorn src.main:app --port 8001`)

## Setup

```bash
cd trust-frontend
cp .env.example .env      # adjust ports if needed
npm install
npm run dev               # starts on http://localhost:3000
```

## Environment Variables

| Variable      | Default                  | Description         |
|---------------|--------------------------|---------------------|
| VITE_BA_API   | http://localhost:8000    | P4 BA backend URL   |
| VITE_PM_API   | http://localhost:8001    | P6 PM backend URL   |

## Features

### Portfolio 4 — Business Analysis
| Page                | Endpoint(s) Used                            |
|---------------------|---------------------------------------------|
| Requirements        | `GET/POST/PUT/DELETE /api/v1/ba/requirements/` |
| Use Cases           | `GET/POST/DELETE /api/v1/ba/use-cases/`     |
| Acceptance Criteria | `GET/POST/DELETE /api/v1/ba/acceptance-criteria/` |
| Dependencies (CPDR) | `GET/POST/PUT /api/v1/ba/dependencies/`     |
| Traceability        | `GET /api/v1/ba/traceability/{id}`          |

### Portfolio 6 — Project Management
| Page          | Endpoint(s) Used                            |
|---------------|---------------------------------------------|
| Epics         | `GET/POST/DELETE /epics/`                   |
| Tasks         | `GET/POST/PUT/DELETE /tasks/` + workflow actions (`/start`, `/submit`, `/approve`) |
| Blockers      | `GET/POST/PUT /blockers/` + `/resolve`      |
| Traceability  | `GET /traceability/{id}`                    |

## Auth
- Both systems use JWT Bearer tokens stored in `localStorage`
- Tokens decoded client-side to extract `sub` (email) and `role`
- P4 roles: `Admin`, `Mentor`, `BA_Intern`, `Reviewer`, `PM_Team`
- P6 roles: `Admin`, `PM`, `Developer`, `QA`
- You can be logged in to both backends simultaneously

## Build

```bash
npm run build    # outputs to dist/
npm run preview  # preview production build
```

## Known Issues / Next Steps
- [ ] CORS: P4 backend currently has `allow_origins=["*"]` — restrict to frontend origin in production
- [ ] P6 has no CI pipeline — add `.github/workflows/backend-ci.yml` (see Mini's task)
- [ ] `ba_enums.py`, `ba_validation.py`, `ba_lifecycle.py` are empty — lifecycle validation not yet enforced server-side
- [ ] P6 `create_epic` does not auto-generate `epic_id` — frontend generates `EPIC-{random}` as workaround
- [ ] Subtask management UI not yet implemented (routes exist in backend)

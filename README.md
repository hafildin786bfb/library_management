# Athenaeum — Library Management Frontend

Single-role React frontend for the Library Management System (`library_frontend`).

## Features
- **Single-Role Authentication (`/login`)**: Protected librarian console with remember-me session storage and demo credentials for immediate testing.
- **Overview Dashboard (`/`)**: Real-time counts for catalog titles, available shelf copies, active loans, overdue alerts, and recent circulation.
- **Books Catalog (`/books`)**: Search by title, author, ISBN, or shelf; filter by category or stock; add, edit, delete, and issue books.
- **Circulation Desk (`/circulation`)**: Issue books, process returns, renew due dates (+7 days), and calculate overdue late fees.
- **Members Directory (`/members`)**: Register, edit, search, and toggle active/inactive member status.

## Quick Start
```bash
npm install
npm run dev
```

Demo librarian credentials (when `VITE_API_URL` is not set):
- Email / username: `librarian@library.local` or `librarian`
- Password: `password123`

## Connecting `library_backend`
Copy `.env.example` to `.env` and set `VITE_API_URL` (for example `http://localhost:8000/api`). Expected endpoints:
- `POST /auth/login` -> `{ token, user }`
- `GET/POST /books`, `PUT/DELETE /books/:id`
- `GET/POST /members`, `PUT /members/:id`
- `GET/POST /loans`, `POST /loans/:id/return`, `POST /loans/:id/renew`

## Scripts
- `npm run dev` — Start Vite dev server
- `npm run build` — Build production bundle into `dist/`
- `npm test` — Run domain logic unit tests

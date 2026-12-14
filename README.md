# CourseTrack

CourseTrack is a fast, multilingual (English / French) academic task, deadline, and schedule manager built with React 18, Vite, and Express.

## Features
- **Overview**: Live workspace statistics and quick-start workflow.
- **Assignment Dashboard**: Create, edit, search, filter (`All`, `Active`, `Done`, `Overdue`), toggle completion optimistically, update due dates inline, and delete assignments.
- **Calendar View**: Native localized monthly grid (`EN` / `FR`) with selected-day agenda, assignment due markers, and full event scheduling/editing/deletion.
- **Notification Center**: Automatically surfaces overdue tasks, upcoming assignments (next 7 days), and upcoming events with one-click completion.
- **Storage**: Connects to MongoDB (`MONGODB_URI`) when available, and seamlessly falls back to local JSON persistence (`backend/data.json`) with in-memory JSON buffer caching.

## Quick Start

```bash
# 1. Install frontend & backend dependencies
npm install
npm --prefix backend install

# 2. Build production bundle and run full-stack server on :5000
npm run build
npm --prefix backend start
```

For development with hot reload:
```bash
npm --prefix backend start   # API on :5000
npm run dev                  # Vite dev server on :3000 (proxies /api -> :5000)
```

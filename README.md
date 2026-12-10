# Hello App

A beginner-friendly starter: FastAPI backend + HTML/JS frontend + SQLite, with signup and login.

## Run on your computer

```powershell
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

Open http://127.0.0.1:8000

## API

| Method | Path | What it does |
|---|---|---|
| GET | /health | Returns `{"status":"ok"}` |
| POST | /api/signup | Body `{"username","password"}` → token |
| POST | /api/login | Body `{"username","password"}` → token |
| GET | /api/hello | Needs header `Authorization: Bearer <token>` |

Interactive API docs: http://127.0.0.1:8000/docs

## Tech stack
FastAPI, Uvicorn, PyJWT, SQLite. Hosted on Render.

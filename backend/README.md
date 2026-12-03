# Backend

FastAPI server for replays, live timing and lap-time predictions. The full guide, including the database, is in the [root README](../README.md#local-development-setup).

## Setup

The backend uses **Python 3.12** (see [`/.python-version`](../.python-version)). Every version in `requirements.txt` is pinned, so everyone installs the same packages.

```bash
cd backend
python3.12 -m venv .venv          # Windows: py -3.12 -m venv .venv
source .venv/bin/activate         # Windows: .venv\Scripts\Activate.ps1
python --version                  # should say 3.12.x
pip install -r requirements.txt
```

Copy `.env.example` to `.env` and fill in what you need. Then start the API:

```bash
cd src
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

API docs: http://localhost:8000/docs

## Run the tests

From the repository root:

```bash
backend/.venv/bin/python -m unittest discover -s tests      # Windows: backend\.venv\Scripts\python
```

## If imports fail

Errors like `numpy.core.multiarray failed to import` or `No module named 'numpy._core'` mean the venv was made with a different Python than its packages were built for. Delete `backend/.venv` and repeat the setup with Python 3.12.

## Changing a dependency

Pin the new version in `requirements.txt` (`package==x.y.z`), reinstall, run the tests, and commit the change.

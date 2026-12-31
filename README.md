# GW OSPO Luma

An event registration and check-in app for George Washington University's Open Source Program Office.

## Run locally

```bash
npm install
npm run dev
```

The UI works in demo mode without the API. To enable persistent registration and check-in, start the FastAPI service in another terminal:

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8010
```

Open `http://localhost:3000`. Camera access requires `localhost` or HTTPS and permission from the browser. The scanner also accepts a pass code manually so staff can test the flow without a camera. If you use another API port, set `NEXT_PUBLIC_API_URL` before starting Next.js.

The demo staff login is `staff@gwu.edu` / `gwuospo2025`. When the API is running, credentials are validated by FastAPI and sessions expire after 12 hours. The browser stores only the session token; attendee data is stored in `backend/luma.db`.

## Google sign-in

Create a Google OAuth web client and add `http://localhost:3000` as an authorized JavaScript origin. Set `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in the frontend environment and the same `GOOGLE_CLIENT_ID` in the backend environment. The backend callback is `http://localhost:8010/api/auth/google/callback`. Sign-in completes in the current tab and returns to the dashboard with a server-validated session.

For a deployment, configure these values in the hosting provider (a local `.env.local` is not used by the deployed service):

- Frontend build: `NEXT_PUBLIC_API_URL=https://<your-api-host>` and `NEXT_PUBLIC_GOOGLE_CLIENT_ID=<client-id>`.
- Backend: `GOOGLE_CLIENT_ID=<same-client-id>`, `FRONTEND_URL=https://<your-frontend-host>`, and `CORS_ORIGINS=https://<your-frontend-host>`.
- Google Cloud OAuth client: add the frontend host under Authorized JavaScript origins and `https://<your-api-host>/api/auth/google/callback` under Authorized redirect URIs.

Redeploy the frontend after changing `NEXT_PUBLIC_*` values because Next.js embeds them at build time.

## Automatic registration emails

The public `/register` page emails each registrant their QR pass when SMTP is configured. Copy the SMTP settings from `backend/.env.example` into `backend/.env`. For Gmail, use an App Password rather than your normal Google password. Registration still succeeds when SMTP is not configured, but the response will say that email delivery is pending.

For the backend, copy `backend/.env.example` to `backend/.env`, put your client ID there, and restart Uvicorn. The backend loads that file automatically.

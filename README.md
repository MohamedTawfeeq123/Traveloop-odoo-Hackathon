# Traveloop — Setup Guide

## Backend

```
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
python seed.py
python app.py
```

Runs on: http://localhost:5000

## Frontend

```
cd frontend
npm install
npm run dev
```

Runs on: http://localhost:5173

## Default flow

1. Open http://localhost:5173
2. Sign up for an account
3. Create a trip
4. Add stops and activities in the Itinerary Builder
5. View budget, checklist, notes per trip

## Admin dashboard

On first backend start, a **platform admin** account is created if it does not exist (SQLite migration adds `is_admin` if needed).

**Default credentials**

- Email: `admin@traveloop.local`
- Password: `TraveloopAdmin2024!`

Override with environment variables before starting the server:

- `TRAVELOOP_ADMIN_EMAIL`
- `TRAVELOOP_ADMIN_PASSWORD`

Log in at the normal login page. Admins are redirected to `/admin` (analytics, charts, user management). Other users cannot open `/admin`.
# Traveloop-odoo-Hackathon

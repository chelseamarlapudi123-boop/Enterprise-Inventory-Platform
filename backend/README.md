# Enterprise Inventory Backend

## Setup

1. Copy `.env.example` to `.env`
2. Set `MONGODB_URI` and `JWT_SECRET`
3. Install dependencies:
   - `npm install`
4. Run in development:
   - `npm run dev`

## Environment Variables

- `PORT`
- `MONGODB_URI`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `CORS_ORIGIN`

## API Base

- Base URL: `http://localhost:5000`
- Health: `GET /health`
- API root: `/api`

## Route Groups

- `/api/auth`
- `/api/branches`
- `/api/products`
- `/api/inventory`
- `/api/sales`
- `/api/forecast`

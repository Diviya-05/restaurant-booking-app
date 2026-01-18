# restaurant-booking-app
A full-stack Restaurant Table Booking application built with React (frontend) and Express.js (backend), using Supabase Postgres for database and Supabase Auth for authentication. Users can sign up/login, create table bookings, view upcoming and past bookings, and cancel bookings securely. JWT-based authorization ensures protected API access.

## Tech Stack
- Frontend: React
- Backend: Express.js Node.js
- Database: Supabase Postgres
- Authentication: Supabase Auth (JWT-based)

## Running Locally

### Frontend
```bash
cd restaurant-booking-frontend
npm start

### Backend
cd backend
node index.js

Auth method used (Supabase Auth)

Database Schema / Collection Structure
Profiles Table

Stores user profile information.

CREATE TABLE profiles (
  id uuid PRIMARY KEY DEFAULT auth.uid(),
  name text,
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert their own profile"
  ON profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

Bookings Table

Stores booking information for users.

CREATE TABLE bookings (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id uuid REFERENCES auth.users(id) NOT NULL,
    booking_date date NOT NULL,
    booking_time time NOT NULL,
    guests int NOT NULL CHECK (guests BETWEEN 1 AND 10),
    booking_name text NOT NULL,
    phone text,
    special_requests text,
    status text DEFAULT 'Booked' CHECK (status IN ('Booked', 'Cancelled')),
    created_at timestamp DEFAULT now(),
    updated_at timestamp DEFAULT now()
);

ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can create their own bookings"
  ON bookings
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own bookings"
  ON bookings
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own bookings"
  ON bookings
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);


Note: Row-Level Security ensures that each user can only view, insert, or update their own data.

2. Environment Variables

Create a .env file at the project root:

SUPABASE_URL=https:your_url
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
FRONTEND_URL=http://localhost:3000   




3. JWT Authentication

All protected routes use a middleware authenticate that checks the Authorization header.

Token format: Bearer <JWT_TOKEN>

The middleware verifies the token using Supabase’s getUser function.

If the token is valid, req.user will contain the logged-in user’s information.

If invalid or missing, the API responds with a 401 Unauthorized error.

Example Middleware:

const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "Missing token" });

  const token = authHeader.split(" ")[1];
  const { data: { user }, error } = await supabase.auth.getUser(token);

  if (error || !user) return res.status(401).json({ error: "Invalid token" });

  req.user = user;
  next();
};

4. Example API Requests
Create a Booking
POST /api/bookings
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json

{
  "booking_date": "2026-01-20",
  "booking_time": "19:00",
  "guests": 4,
  "booking_name": "Anu",
  "phone": "9876543210",
  "special_requests": "Window seat"
}

Get All Bookings for Logged-in User
GET /api/bookings
Authorization: Bearer <JWT_TOKEN>

Get Booking by ID
GET /api/bookings/<booking_id>
Authorization: Bearer <JWT_TOKEN>

Cancel a Booking
PATCH /api/bookings/<booking_id>/cancel
Authorization: Bearer <JWT_TOKEN>

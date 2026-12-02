# EventHive API

EventHive is a backend REST API for event management and ticket booking built with Node.js, Express 5, TypeScript, and PostgreSQL (Neon). It supports stateless JWT authentication, role-based access control (`organizer` vs. `attendee`), parameterized SQL queries (`pg.Pool`), and centralized error handling.

## Live Deployment & Links
- **Live API URL:** https://eventhive-api-project.vercel.app
- **GitHub Repository:** https://github.com/fireflyurmi/eventhive-api-project
- **Technical Interview Videos:** https://drive.google.com/drive/folders/1zckTJorq6gqcZdbbanUVwfxHNUFkxnnP?usp=sharing

---

## Tech Stack
- **Runtime & Framework:** Node.js, Express 5, TypeScript
- **Database:** PostgreSQL (Neon) with `pg` (`pg.Pool` connection pooling)
- **Authentication & Security:** JSON Web Tokens (JWT), `bcrypt` password hashing, parameterized SQL queries
- **Deployment:** Vercel

---

## Project Structure
```text
src/
├── config/          # Database pool & environment configuration
├── middleware/      # JWT authentication (`authenticate`), RBAC (`requireRole`), and error handler
├── modules/
│   ├── auth/        # Signup & login routes, controllers, and services
│   ├── event/       # Event CRUD routes, controllers, and services
│   └── booking/     # Ticket booking & cancellation routes, controllers, and services
├── types/           # TypeScript interfaces & Express request extensions
├── utils/           # Custom error classes & helper utilities
├── app.ts           # Express application & route registration
└── server.ts        # Server entry point
```

---

## Environment Variables (`.env.example`)
Create a `.env` file in the root directory based on `.env.example`:

```env
DATABASE_URL=postgresql://username:password@your-neon-host.neon.tech/neondb?sslmode=require
JWT_SECRET=your_strong_jwt_secret_key
JWT_EXPIRES_IN=month/day/hr
PORT=relevant port
```

---

## Local Setup Instructions

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/fireflyurmi/eventhive-api-project.git](https://github.com/fireflyurmi/eventhive-api-project.git)
   cd eventhive-api-project
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment variables:**
   Create a `.env` file in the project root using `.env.example` as a reference and add your PostgreSQL `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and `PORT`.

4. **Build and run the project:**
   ```bash
   npm run build
   npm start
   ```
   For development mode (check `package.json` for your exact dev script):
   ```bash
   npm run dev
   ```

---

## API Endpoint Documentation

### Health Check
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Checks whether the API server is running |

### Authentication (`/api/v1/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/signup` | Public | Register a new user account |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user credentials and return a JWT token |

**Protected Route Header Format:**
```http
Authorization: Bearer <your_jwt_token>
```

### Events (`/api/v1/events`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/events` | Public | Retrieve all events |
| `GET` | `/api/v1/events/:id` | Public | Retrieve a single event by ID |
| `POST` | `/api/v1/events` | Authenticated (`organizer`) | Create a new event |
| `PATCH` | `/api/v1/events/:id` | Authenticated (`organizer`) | Update an existing event by ID |
| `DELETE` | `/api/v1/events/:id` | Authenticated (`organizer`) | Delete an event by ID |

### Bookings (`/api/v1/bookings`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/bookings` | Authenticated | Create a new ticket booking |
| `GET` | `/api/v1/bookings` | Authenticated | Retrieve bookings for the authenticated user |
| `PATCH` | `/api/v1/bookings/:id/cancel` | Authenticated | Cancel an existing booking by ID |

---

## Key Backend Architecture Highlights
- **Stateless JWT Authentication:** Tokens are verified via `authenticate` middleware and decoded user information is attached to the request.
- **Role-Based Access Control (RBAC):** `requireRole("organizer")` restricts event creation, update, and deletion to organizer accounts.
- **SQL Injection Prevention:** PostgreSQL queries use parameterized placeholders (`$1`, `$2`, ...) via `pg.Pool`.
- **Centralized Error Handling:** A 4-parameter Express error handler `(err, req, res, next)` handles errors consistently across the application.
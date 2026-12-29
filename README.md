# SecureCRM

A mini Customer Relationship Management system. Staff can store, search and update customers and log every call, follow-up and purchase. Admins can also delete records and manage staff accounts.

Built with Node.js, Express, MongoDB Atlas, Mongoose, bcrypt and JSON Web Tokens. Login and route protection are our own code, with no third-party authentication service.

## Set up

You need Node.js 20 or later and a MongoDB Atlas cluster.

1. Install the packages: `npm install`
2. Copy `.env.example` to `.env`.
3. In `.env`, set `MONGO_URI` to your Atlas connection string. Put the database name before the `?`, like this: `...mongodb.net/securecrm?...`
4. Set `JWT_SECRET` to a long random value. This prints one:
   `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
5. Start the server: `npm start`
6. Open http://localhost:5000. **The first account registered becomes the admin.**

Never commit `.env`. It is listed in `.gitignore`.

### If the database does not connect

| Message | Fix |
|---|---|
| `bad auth` | Check the database username and password. Special characters in the password must be URL-encoded. |
| `Could not connect to any servers` | Add your IP address under Network Access in Atlas. |
| `querySrv ECONNREFUSED` | Your network blocks the DNS lookup. Try another network or change your DNS server. |

## Commands

| Command | What it does |
|---|---|
| `npm start` | Starts the server |
| `npm run dev` | Starts the server and restarts it when a file changes |
| `npm test` | Runs the automated tests on a temporary database |
| `npm run seed` | Creates the admin and staff test accounts set in `.env` |
| `npm run demo` | Runs the app on a temporary database, without Atlas. Data is lost when it stops. |

The first `npm test` or `npm run demo` downloads a copy of MongoDB, which can take a few minutes.

`postman/SecureCRM.postman_collection.json` holds the same tests for Postman. Run it from top to bottom on an empty database.

## How a request travels

```
Browser or Postman
  -> app.js         security headers, CORS, rate limit, JSON
  -> routes/        matches the URL
  -> middleware/    protect (401), authorize (403), validate (400)
  -> controllers/   does the work
  -> models/        schema rules and queries
  -> MongoDB Atlas
```

## Folders and module owners

| Module | Owner | Files |
|---|---|---|
| 1. Database & Configuration | K Navaneswar Reddy | `server.js`, `config/db.js`, `models/`, `scripts/seed.js`, `.env.example` |
| 2. Authentication | Manvith | `controllers/authController.js`, `routes/authRoutes.js`, password hook in `models/User.js` |
| 3. Middleware & Security | G Aravind | `middleware/`, `app.js` |
| 4. Customer Management | Aditya Srivastava | `controllers/customerController.js`, `controllers/exportController.js`, `routes/customerRoutes.js` |
| 5. Interactions & Admin | G Akshay | `controllers/interactionController.js`, `controllers/userController.js`, their routes, `public/` |

## API

All paths start with `/api`. Protected routes need the header `Authorization: Bearer <token>`.

| Method | Path | Access |
|---|---|---|
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public |
| GET | `/auth/me` | Logged in |
| GET | `/customers?search=&status=&page=&limit=` | Logged in |
| POST | `/customers` | Logged in |
| GET | `/customers/export` | Admin |
| GET | `/customers/:id` | Logged in |
| PUT | `/customers/:id` | Logged in |
| DELETE | `/customers/:id` | Admin |
| GET | `/customers/:id/interactions` | Logged in |
| POST | `/customers/:id/interactions` | Logged in |
| DELETE | `/interactions/:id` | Admin |
| GET | `/users` | Admin |
| PATCH | `/users/:id/role` | Admin |
| PATCH | `/users/:id/status` | Admin |
| DELETE | `/users/:id` | Admin |

Search ignores upper and lower case and matches any part of the name, email or company.

The export sends a CSV file using streams. In Postman, use "Send and Download" to save it.

Unexpected server errors are written to `logs/error.log`.

See [VIVA_GUIDE.md](VIVA_GUIDE.md) for how the code maps to the course modules.

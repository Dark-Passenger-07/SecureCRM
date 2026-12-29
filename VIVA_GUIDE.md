# SecureCRM: Viva Guide

How our code maps to the course modules, in simple words.
"Course module" means the syllabus. "Team module" means who owns the file (see README.md).

## The project in one minute

SecureCRM is a backend API for a small shop. Staff log in, save customers and log calls or purchases. Admins can also delete records, export customers and manage staff.

One request, for example `GET /api/customers`:

1. `app.js` adds security headers and reads JSON.
2. `routes/customerRoutes.js` matches the URL.
3. `middleware/auth.js` checks the token. A bad token gets **401**.
4. `middleware/role.js` checks the role on admin routes. A wrong role gets **403**.
5. `middleware/validate.js` checks the input. Bad input gets **400**.
6. `controllers/customerController.js` does the work.
7. `models/Customer.js` talks to MongoDB, and the reply goes back as JSON.

## Course modules and our code

| Course module | Where to show it |
|---|---|
| 1. Node.js and Express | `server.js` starts the server, `app.js` builds the app, `routes/` has modular routing |
| 2. SQLite | Not used. We use MongoDB instead |
| 3. REST API and validation | `routes/`, `controllers/`, `middleware/validate.js` |
| 4. Authentication | `controllers/authController.js`, `middleware/auth.js`, password hashing in `models/User.js` |
| 5. Middleware, roles, errors | `middleware/` and the order of steps in `app.js` |
| 6. Files and async | `middleware/logger.js` (`fs` module), `async/await` in every controller |
| 7. Streams | `controllers/exportController.js` |
| 8. MongoDB and Mongoose | `config/db.js`, `models/` |
| 9. MongoDB CRUD and queries | `controllers/customerController.js` (filter, search, sort, pages) |
| 10. Secure MongoDB APIs | Everything together: `routes/customerRoutes.js` is the best file to open |

## Short answers

### 1. Node.js and Express

- **What is Node.js?** A program that runs JavaScript outside the browser.
- **What is Express?** A small framework on Node.js that makes routes and middleware easy.
- **Why are `app.js` and `server.js` separate?** `app.js` builds the app and `server.js` starts it. The tests can use the app without starting the real server.

### 3. REST API

- **Which methods do we use?** GET reads, POST creates, PUT updates a customer, PATCH changes one field, DELETE removes.
- **`req.params`, `req.query`, `req.body`?** Params are in the path (`/:id`), query comes after `?`, body is the JSON sent.
- **Status codes?** 200 OK, 201 created, 400 bad input, 401 not logged in, 403 not allowed, 404 not found, 409 duplicate, 429 too many tries, 500 server error.

### 4. Authentication

- **How are passwords stored?** As bcrypt hashes. Hashing is one-way, so nobody can read the password back.
- **What is a JWT?** A signed token with the user's id and role. If someone changes it, the signature no longer matches and they get 401.

### 5. Middleware

- **What is middleware?** A function that runs before the controller. It sends a reply or calls `next()`.
- **Built-in and custom?** `express.json()` and `express.static()` are built in. `protect`, `authorize`, `validate` and `errorHandler` are ours.
- **401 or 403?** 401 means "we do not know you". 403 means "we know you, but you are not allowed".

### 6. Files and async (`middleware/logger.js`)

- **What does it do?** It writes unexpected errors to `logs/error.log`.
- **Where is the synchronous call?** `fs.mkdirSync` creates the folder once at startup. Blocking is fine there because no user is waiting.
- **Where is the asynchronous call?** `fs.promises.appendFile` adds a line while the server is running, without blocking other requests.
- **What if writing fails?** `try/catch` catches it, so the server keeps running.
- **Callback, promise, async/await?** A callback is a function called when the work is done (see `app.listen` in `server.js`). A promise is an object for a future result. `async/await` is an easier way to write promises.

### 7. Streams (`controllers/exportController.js`)

- **What does it do?** `GET /api/customers/export` sends all customers as a CSV file. Admin only.
- **Why use a stream?** It handles one customer at a time, so it never loads the whole collection into memory.
- **Which streams are there?**
  1. Readable: the MongoDB cursor, which gives customers.
  2. Transform: `toCsvLine`, which turns a customer into a line of text.
  3. Writable: `res`, which sends the text to the user.
- **What does `pipeline` do?** It connects the streams and slows the reading down when the user's connection is slow. If one stream fails, it closes them all and throws the error.
- **What is a duplex stream?** One that can be read and written. A Transform is a duplex stream that changes the data on the way through.
- **What is a buffer?** A small piece of memory holding raw bytes. Streams keep data in buffers while it waits to be sent.

### 8. MongoDB and Mongoose

- **How do we connect?** `mongoose.connect(MONGO_URI)` in `config/db.js`. The address is kept in `.env`, which is not on GitHub.
- **Native driver or Mongoose?** The native driver is the basic library for MongoDB. Mongoose is built on it and adds schemas, validation and hooks. We use Mongoose.
- **Schema or model?** A schema is the rules for the data. A model uses the schema to run queries.

### 9. CRUD and queries

| Action | Mongoose method |
|---|---|
| Create | `Customer.create()` |
| Read | `Customer.find()`, `Customer.findById()` |
| Update | `Customer.findByIdAndUpdate()` |
| Delete | `customer.deleteOne()`, `Interaction.deleteMany()` |

- **How does search work?** It uses `$regex` with the option `i`, which ignores upper and lower case. Searching "zen" finds "Zenith". `$or` checks the name, email and company.
- **Why `escapeRegex`?** Symbols such as `.` and `*` have special meanings in a regex. We escape them so they are searched as normal text.
- **What is the weak point of this search?** It reads every customer, so it would be slow with very large data. For a small shop it is fine.
- **How do sorting and pages work?** `.sort({ createdAt: -1 })` puts the newest first. `.skip()` passes over earlier pages and `.limit()` takes one page.

### 10. Everything together

Open `routes/customerRoutes.js` and read this line from left to right:

```js
router.delete('/:id', authorize('admin'), idRule, validate, deleteCustomer);
```

`router.use(protect)` above it has already checked the login. Then: check the role, check the id, report bad input, delete.

## Changes to the team PDFs

The team PDFs were written before these changes. Use this instead:

| Team PDF | What is different now |
|---|---|
| 1. Database (Navaneswar) | `Customer` has no text index. The index questions still apply to the `User` email and `Interaction` customer indexes |
| 3. Middleware (Aravind) | New file `middleware/logger.js`. `errorHandler` calls it |
| 4. Customers (Aditya) | Search uses `$regex`, so "zen" **does** find "Zenith". Two words are searched as one phrase. New file `controllers/exportController.js` and its route |
| 2 and 5 (Akshay, Manvith) | No change to the code they explain. The Postman collection has two new export requests |

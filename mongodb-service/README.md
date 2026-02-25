# 🗄️ NexaRats MongoDB Service

A lightweight Express.js microservice that connects to **MongoDB Atlas** and exposes RESTful API endpoints for the NexaRats Inventory system.

---

## � Project Structure

```
mongodb-service/
├── models/
│   └── User.js          # Mongoose schema for the User collection
├── .env                 # Environment variables (DB connection string)
├── package.json         # Dependencies & scripts
├── server.js            # Main entry — Express server + MongoDB connection
└── README.md            # This file
```

---

## ⚙️ Tech Stack

| Technology | Purpose |
|------------|---------|
| **Node.js** | Runtime |
| **Express 5** | Web framework |
| **Mongoose 9** | MongoDB ODM |
| **dotenv** | Environment variable management |
| **cors** | Cross-origin resource sharing |
| **nodemon** | Auto-restart on file changes (dev) |

---

## 🚀 Getting Started

### 1. Install Dependencies

```bash
cd mongodb-service
npm install
```

### 2. Configure Environment

Create a `.env` file in the root of `mongodb-service/` (already included):

```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.trm8lb6.mongodb.net/?appName=Cluster0
```

> ⚠️ **Never commit `.env` to version control.** Make sure it is listed in `.gitignore`.

### 3. Run the Server

**Development** (auto-restart on changes):
```bash
npm run dev
```

**Production**:
```bash
npm start
```

You should see output like:
```
-----------------------------------------
🚀 MongoDB Connected: cluster0-shard-00-01.trm8lb6.mongodb.net
-----------------------------------------
📡 Server running on port 5000
```

---

## 📡 API Endpoints

### Health Check

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/`      | Returns a status message confirming the service is running |

**Response:**
```
MongoDB Service is running...
```

---

### Users

| Method | Endpoint   | Description |
|--------|------------|-------------|
| `GET`  | `/users`   | Retrieve all users |
| `POST` | `/users`   | Create a new user |

#### `POST /users` — Create a User

**Request Body** (JSON):
```json
{
  "name": "Surya",
  "email": "surya@example.com",
  "role": "admin"
}
```

| Field   | Type   | Required | Default  |
|---------|--------|----------|----------|
| `name`  | String | ✅ Yes   | —        |
| `email` | String | ✅ Yes   | —        |
| `role`  | String | ❌ No    | `"user"` |

**Success Response** (`201 Created`):
```json
{
  "_id": "65a1b2c3d4e5f6a7b8c9d0e1",
  "name": "Surya",
  "email": "surya@example.com",
  "role": "admin",
  "createdAt": "2026-02-24T17:00:00.000Z",
  "__v": 0
}
```

**Error Response** (`400 Bad Request`):
```json
{
  "error": "User validation failed: email: Path `email` is required."
}
```

#### `GET /users` — Get All Users

**Success Response** (`200 OK`):
```json
[
  {
    "_id": "65a1b2c3d4e5f6a7b8c9d0e1",
    "name": "Surya",
    "email": "surya@example.com",
    "role": "admin",
    "createdAt": "2026-02-24T17:00:00.000Z",
    "__v": 0
  }
]
```

---

## 🧩 User Model Schema

Defined in `models/User.js`:

| Field       | Type   | Required | Unique | Default      |
|-------------|--------|----------|--------|--------------|
| `name`      | String | ✅       | ❌     | —            |
| `email`     | String | ✅       | ✅     | —            |
| `role`      | String | ❌       | ❌     | `"user"`     |
| `createdAt` | Date   | ❌       | ❌     | `Date.now()` |

---

## 🔧 Scripts

| Script        | Command            | Description |
|---------------|--------------------|-------------|
| `npm start`   | `node server.js`   | Start the server |
| `npm run dev` | `nodemon server.js`| Start with auto-reload |

---

## 🛡️ Environment Variables

| Variable      | Description                          | Example |
|---------------|--------------------------------------|---------|
| `PORT`        | Port the server listens on           | `5000`  |
| `MONGODB_URI` | MongoDB Atlas connection string      | `mongodb+srv://...` |

---

## 📌 Notes

- The service uses **ES Modules** (`"type": "module"` in `package.json`).
- MongoDB connection is established on server startup via `connectDB()`.
- If the database connection fails, the process exits with code `1`.
- CORS is enabled for all origins by default — restrict in production.

---

## 📄 License

ISC

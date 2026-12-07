# Community Garden Planner — Shared Garden Task Coordinator

A full-stack MERN (MongoDB, Express.js, React, Node.js) web application for coordinating shared community garden plots, plant records, volunteers, and gardening tasks.

---

## Features

- **Live Dashboard**: Real-time statistics from MongoDB including total plots, active plants, pending/completed/overdue tasks, task completion breakdown by category, plot utilization overview, upcoming activities, and recent updates.
- **Garden Plot Management**: Full CRUD with unique plot number enforcement, soil types, planting statuses, volunteer assignments, and **conflicting assignment detection** (warns and requires confirmation before overriding an existing volunteer assignment or when multiple active volunteers are assigned to the same plot).
- **Task Management**: Full CRUD with categories (`Watering`, `Planting`, `Fertilizing`, `Weeding`, `Harvesting`, `Maintenance`), priorities (`Low`, `Medium`, `High`), statuses (`Pending`, `In Progress`, `Completed`), search, multi-filter support, date validation (`dueDate >= startDate`), and **automatic overdue task detection**.
- **Plant Record Management**: Full CRUD tracking plant category, associated plot, planting date, expected harvest date, watering frequency, growth status, and notes.
- **Volunteer Management**: Full CRUD with unique email validation, skills tagging, availability tracking, and live view of assigned tasks.
- **Schedule View**: Chronological day-by-day activity view organized by due date, highlighting overdue tasks and allowing one-click completion toggles.

---

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router v6, Axios, Lucide React
- **Backend**: Node.js, Express.js, Mongoose, express-validator, dotenv, cors
- **Database**: MongoDB (MongoDB Atlas or local MongoDB)

---

## Project Structure

```text
Community-Garden-Planner/
├── client/
│   ├── src/
│   │   ├── components/       # ConfirmDialog, EmptyState, LoadingSpinner, Modal, StatCard, StatusBadge
│   │   ├── context/          # ToastContext
│   │   ├── hooks/            # useToast
│   │   ├── layouts/          # DashboardLayout (responsive sidebar + header)
│   │   ├── pages/            # Dashboard, GardenPlots, Tasks, PlantRecords, Volunteers, Schedule
│   │   ├── services/         # Axios instance & API modules (api.js)
│   │   ├── utils/            # Date formatters
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── server/
│   ├── config/
│   │   └── db.js             # MongoDB connection
│   ├── controllers/          # dashboardController, plotController, taskController, plantController, volunteerController
│   ├── middleware/           # errorMiddleware (notFound, errorHandler), validateRequest
│   ├── models/               # GardenPlot, Task, Plant, Volunteer
│   ├── routes/               # dashboardRoutes, plotRoutes, taskRoutes, plantRoutes, volunteerRoutes
│   ├── utils/                # AppError, asyncHandler, seed.js
│   ├── validators/           # express-validator rules for all resources
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── .gitignore
└── README.md
```

---

## Setup & Installation

### 1. Prerequisites

- Node.js (v18+ recommended)
- npm
- A MongoDB Atlas cluster or local MongoDB instance

### 2. Configure Environment Variables

**Backend (`server/.env`):**
Copy `server/.env.example` to `server/.env` and set your MongoDB connection string:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
CLIENT_URL=http://localhost:5173
```

**Frontend (`client/.env`):**
Copy `client/.env.example` to `client/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Install Dependencies

Run in two separate terminals (or sequentially):

```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 4. (Optional) Seed Sample Data

To populate realistic sample volunteers, garden plots, plants, and tasks (including overdue tasks for demonstration):

```bash
cd server
npm run seed
```

### 5. Run the Application

Start the backend and frontend in separate terminals:

**Terminal 1 — Backend:**
```bash
cd server
npm run dev
```
The Express API runs at `http://localhost:5000`.

**Terminal 2 — Frontend:**
```bash
cd client
npm run dev
```
The React app runs at `http://localhost:5173`.

---

## API Endpoint Documentation

Base URL: `http://localhost:5000/api`

### Health & Dashboard
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | API health check |
| `GET` | `/api/dashboard` | Aggregated dashboard statistics, category breakdown, plot utilization, upcoming & recent activities |

### Garden Plots (`/api/plots`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/plots` | List all plots (supports `?search=`, `?status=`, `?soilType=`) |
| `GET` | `/api/plots/:id` | Get a single plot with its plants and tasks |
| `POST` | `/api/plots` | Create a new plot (rejects duplicate `plotNumber` with `409`) |
| `PUT` | `/api/plots/:id` | Update a plot (returns `409` conflict prompt if reassigning an already-assigned plot without `forceReassign: true`) |
| `DELETE` | `/api/plots/:id` | Delete a plot and its associated plants/tasks |

### Tasks (`/api/tasks`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/tasks` | List tasks (supports `?status=`, `?priority=`, `?category=`, `?search=`, `?overdue=true`) |
| `GET` | `/api/tasks/:id` | Get single task |
| `POST` | `/api/tasks` | Create a task (validates dates, plot, volunteer; detects plot assignment conflicts unless `allowConflict: true`) |
| `PUT` | `/api/tasks/:id` | Update a task |
| `PATCH` | `/api/tasks/:id/status` | Quick update task status (`Pending`, `In Progress`, `Completed`) |
| `DELETE` | `/api/tasks/:id` | Delete a task |

### Plant Records (`/api/plants`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/plants` | List plant records (supports `?search=`, `?category=`, `?growthStatus=`) |
| `GET` | `/api/plants/:id` | Get single plant record |
| `POST` | `/api/plants` | Create a plant record (validates `expectedHarvestDate >= plantingDate` and valid `plot`) |
| `PUT` | `/api/plants/:id` | Update a plant record |
| `DELETE` | `/api/plants/:id` | Delete a plant record |

### Volunteers (`/api/volunteers`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/volunteers` | List volunteers with assigned tasks (supports `?search=`, `?availability=`) |
| `GET` | `/api/volunteers/:id` | Get single volunteer |
| `POST` | `/api/volunteers` | Create a volunteer (rejects duplicate `email` with `409`) |
| `PUT` | `/api/volunteers/:id` | Update a volunteer |
| `DELETE` | `/api/volunteers/:id` | Delete a volunteer (blocked with `409` if they still have assigned tasks) |

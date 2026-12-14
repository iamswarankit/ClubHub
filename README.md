# ClubHub

ClubHub is a full-stack college club management system built with Node.js, Express, HTML, CSS, and vanilla JavaScript. It enables students to register, join clubs, participate in events, and allows administrators to manage clubs, events, and participation.

## Features

- Student registration and login
- Admin login and protected dashboard
- Session management using `express-session`
- Password hashing with `bcrypt`
- Club creation, editing, deletion, and member management
- Event creation, editing, deletion, and participant registration
- Participation tracking and registration logs
- Responsive UI with modern cards, sidebar dashboard, and toast notifications
- JSON file-based storage for users, clubs, events, and participation data

## Installation

1. Clone or download the project into `c:\Swarankit's Data\ClubHub`
2. Open a terminal in the project folder
3. Run:

```bash
npm install
```

## Run the application

```bash
npm start
```

Then visit: `http://localhost:3000`

## Folder Structure

```
ClubHub/
│
├── server.js
├── package.json
├── README.md
│
├── routes/
│   ├── authRoutes.js
│   ├── clubRoutes.js
│   ├── eventRoutes.js
│   └── participationRoutes.js
│
├── controllers/
│   ├── authController.js
│   ├── clubController.js
│   ├── eventController.js
│   └── participationController.js
│
├── middleware/
│   ├── authMiddleware.js
│   ├── adminMiddleware.js
│   └── errorMiddleware.js
│
├── utils/
│   ├── fileHandler.js
│   └── generateId.js
│
├── data/
│   ├── users.json
│   ├── clubs.json
│   ├── events.json
│   └── participation.json
│
├── public/
│   ├── css/
│   │   └── style.css
│   │
│   ├── js/
│   │   ├── auth.js
│   │   ├── clubs.js
│   │   ├── events.js
│   │   └── dashboard.js
│   │
│   └── images/
│
└── views/
    ├── index.html
    ├── login.html
    ├── register.html
    ├── student-dashboard.html
    └── admin-dashboard.html
```

## API Documentation

### Authentication

- `POST /api/auth/register` — Register a new student
- `POST /api/auth/login` — Login as student or admin
- `POST /api/auth/logout` — Logout current user
- `GET /api/auth/me` — Get current authenticated user

### Clubs

- `GET /api/clubs` — List all clubs
- `POST /api/clubs` — Create a new club (admin only)
- `PUT /api/clubs/:id` — Update club details (admin only)
- `DELETE /api/clubs/:id` — Delete a club (admin only)
- `POST /api/clubs/join/:id` — Student joins a club
- `POST /api/clubs/leave/:id` — Student leaves a club

### Events

- `GET /api/events` — List all events
- `POST /api/events` — Create a new event (admin only)
- `PUT /api/events/:id` — Update event details (admin only)
- `DELETE /api/events/:id` — Delete an event (admin only)
- `POST /api/events/register/:id` — Student registers for an event

### Participation

- `GET /api/participation` — List all participation entries (admin only)
- `POST /api/participation` — Create a participation record (admin only)

## Future Enhancements

- Add email verification and password reset
- Add role-based admin user creation screen
- Replace JSON storage with a database for scalability
- Add search and filtering for clubs and events
- Add notifications via email or SMS
- Add activity analytics and dashboards

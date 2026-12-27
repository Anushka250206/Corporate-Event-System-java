# Corporate Event Management System

A full-stack corporate event management system built with **React**, **Spring Boot**, and **MySQL**.

---

## 🗂️ Project Structure


poweshell: cd "D:\Anushka TY\jfst\corporate-event-system\frontend"
npm start

terminal: cd "D:\Anushka TY\jfst\corporate-event-system\backend"
mvn spring-boot:run

```
corporate-event-system/
├── backend/                  ← Spring Boot REST API
│   ├── pom.xml
│   └── src/main/java/com/corporate/events/
│       ├── config/           ← Security configuration
│       ├── controller/       ← REST endpoints
│       ├── dto/              ← Request/Response objects
│       ├── entity/           ← JPA database models
│       ├── exception/        ← Global error handling
│       ├── repository/       ← JPA data access
│       ├── security/         ← JWT filter & utils
│       └── service/          ← Business logic
├── frontend/                 ← React application
│   ├── package.json
│   └── src/
│       ├── components/       ← Reusable UI components
│       ├── context/          ← Auth context (global state)
│       ├── pages/            ← Page-level components
│       └── services/         ← Axios API calls
└── schema.sql                ← Database setup + sample data
```

---

## ✅ Features

| Feature | Description |
|---|---|
| JWT Login / Sign Up | Roles: ADMIN, ORGANIZER, ATTENDEE |
| Event CRUD | Create, view, edit, delete events |
| Event Registration | Register with seat-limit enforcement |
| Search & Filter | Filter by title, category, status |
| Feedback System | Ratings (1–5) + comments after events |
| Admin Dashboard | User management, stats overview |
| Company & Dept Mapping | Users linked to their organization |

---

## 🔧 Prerequisites

- **Java 17+**
- **Maven 3.8+**
- **Node.js 18+** and npm
- **MySQL 8.0+**

---

## 🚀 Setup & Run

### Step 1 — Database

Open MySQL and run the schema file:

```sql
SOURCE /path/to/corporate-event-system/schema.sql;
```

Or paste the contents of `schema.sql` into MySQL Workbench and execute.

This creates the database, all tables, and inserts sample data.

---

### Step 2 — Backend (Spring Boot)

1. Open `backend/src/main/resources/application.properties`
2. Update your MySQL credentials:

```properties
spring.datasource.username=root
spring.datasource.password=YOUR_PASSWORD
```

3. **In IntelliJ IDEA:**
   - Open the `backend/` folder as a Maven project
   - Wait for dependencies to download
   - Run `CorporateEventsApplication.java` (right-click → Run)

4. **In VS Code:**
   ```bash
   cd backend
   mvn spring-boot:run
   ```

Backend starts on: **http://localhost:8080**

---

### Step 3 — Frontend (React)

```bash
cd frontend
npm install
npm start
```

Frontend starts on: **http://localhost:3000**

---

## 👤 Demo Login Credentials

All passwords are `password123`

| Role | Email | Password |
|---|---|---|
| Admin | admin@corp.com | password123 |
| Organizer | organizer@corp.com | password123 |
| Attendee | priya@corp.com | password123 |

---

## 🛠️ API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register new user |
| POST | /api/auth/login | Login & get JWT |

### Events
| Method | Endpoint | Access |
|---|---|---|
| GET | /api/events | Public |
| GET | /api/events/{id} | Public |
| GET | /api/events/search?title=&category=&status= | Public |
| POST | /api/events | Organizer/Admin |
| PUT | /api/events/{id} | Organizer/Admin |
| DELETE | /api/events/{id} | Organizer/Admin |

### Registrations
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/registrations/events/{eventId} | Register for event |
| DELETE | /api/registrations/events/{eventId} | Cancel registration |
| GET | /api/registrations/my | My registrations |

### Feedback
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/feedback | Submit feedback |
| GET | /api/feedback/events/{eventId} | Get event feedback |

### Admin
| Method | Endpoint | Description |
|---|---|---|
| GET | /api/admin/stats | Dashboard stats |
| GET | /api/admin/users | All users |
| PATCH | /api/admin/users/{id}/toggle | Toggle user active |

---

## 🔐 Roles & Permissions

| Action | ADMIN | ORGANIZER | ATTENDEE |
|---|---|---|---|
| View events | ✅ | ✅ | ✅ |
| Create events | ✅ | ✅ | ❌ |
| Edit/Delete events | ✅ | Own only | ❌ |
| Register for events | ✅ | ✅ | ✅ |
| Submit feedback | ✅ | ✅ | ✅ |
| View all users | ✅ | ❌ | ❌ |
| Toggle user status | ✅ | ❌ | ❌ |

---

## 💡 Troubleshooting

- **Port conflict:** Change server port in `application.properties` (`server.port=8081`)
- **CORS error:** Ensure backend is running on 8080 and frontend on 3000
- **DB connection refused:** Check MySQL is running and credentials are correct
- **JWT errors:** Clear browser localStorage and log in again



cd "$env:USERPROFILE\Downloads\Corporate-Event-System-java"

git status
git switch main
git pull --ff-only origin main

Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue
$mysqlHome = "$env:USERPROFILE\Tools\mysql-26.10.0.1-winx64"
$dataDir = "$env:USERPROFILE\Tools\mysql-data"

& "$mysqlHome\bin\mysqld.exe" `
    --no-defaults `
    --console `
    --basedir="$mysqlHome" `
    --datadir="$dataDir" `
    --port=3306 `
    --bind-address=127.0.0.1


    cd "$env:USERPROFILE\Downloads\Corporate-Event-System-java"

$env:DB_USERNAME = "event_app"

$securePassword = Read-Host "MySQL password" -AsSecureString
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new("", $securePassword).Password

& "$env:USERPROFILE\Tools\apache-maven-3.10.3\bin\mvn.cmd" spring-boot:run


cd "$env:USERPROFILE\Downloads\Corporate-Event-System-java"

npm start

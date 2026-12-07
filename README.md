# 🌍 Love Thy Neighbor
https://ltn-the-world.vercel.app/

## 📌 Project Overview
Love Thy Neighbor is a full-stack, web-based food donation and receiving application serving the Sacramento region. It provides a platform that easily allows individuals and local donors to submit food donations into a listable, filterable catalog, enabling community members in need to claim, coordinate, and pick up those donations.

## 🛠️ Tech Stack
### Frontend
* Programming Language: JavaScript, HTML, CSS
* Framework: React (Vite)
### Backend
* Programming Language: Java 17, PostgreSQL
* Framework: Spring Boot 4 (Spring Security, Spring Data JPA)
### Deployment & Services
* Hosting & Database: Heroku, Vercel
* Notifications & Geocoding: Firebase Cloud Messaging (FCM), Nominatim Geocoding


## 🌟 Core Features

### User Authentication & Security
* User signup, email verification, and login
* Secure JWT authentication stored in `HttpOnly`, `Secure` cookies
* BCrypt password hashing and AES-256-GCM database encryption for sensitive PII
* Role-based access control (**Donor**, **Recipient**, and **Admin**)
* User profile and saved address management

### Food Sharing
* Multi-step food listing uploads (details, photos, pickup location)
* Add food descriptions, allergen/dietary tags, and images
* Set pickup time windows, expiration dates, and custom pickup instructions
* Automated listing expiration and cooldown enforcement

### Location Services
* Pickup address selection and geocoding
* Address Masking: Exact pickup locations remain hidden until a request is approved
* Distance calculation and nearby food discovery

### Dashboard Features
* Browse and filter available food listings by category, distance, and pickup time
* Claim workflow with donor approval/decline coordination and pickup reminders
* In-app notification bells, email alerts, and push notifications
* View past listings and order history
* Add or remove unclaimed listings (to avoid miscommunication or moderation purposes)
* Submit moderation reports, leave post-pickup reviews, and access admin moderation dashboards

## 📝 Jira


## 🧪 Testing

### Backend (JUnit 5 & Mockito)
Navigate to the backend directory and run the Maven wrapper:
```bash
cd lovethyneighbor-backend
./mvnw test       # On macOS/Linux
.\mvnw.cmd test   # On Windows
```

### Frontend (Vitest & React Testing Library)
Run the test runner from the repository root:
```bash
npm run test:run  # Single run
npm test          # Watch mode
```

### Automated CI
Automated testing runs on every push and pull request to `main` and `dev` via GitHub Actions (`.github/workflows/ci.yml`).

## 🚀 Deployment (Single-Dyno Heroku Full-Stack)
The `heroku-deploy` build bundles the Vite React frontend (`dist/`) directly into the Spring Boot JAR (`BOOT-INF/classes/static`) so both frontend and backend run on **one always-on Heroku Basic dyno** (`$7/mo`) + Heroku Postgres Essential-0 (`$5/mo`).

1. **Heroku Buildpacks (in order):**
   * `heroku/nodejs` (runs `npm ci` and `heroku-postbuild` -> `npm run build`)
   * `heroku/java` (builds root `pom.xml` -> embeds `dist/` into `lovethyneighbor-backend/target/lovethyneighbor-0.0.1-SNAPSHOT.jar`)
   * Ensure `NPM_CONFIG_PRODUCTION` is **not** set to `true` so Vite (`devDependencies`) is available during the build.
2. **Required Heroku Config Vars:**
   * `ENCRYPTION_KEY`, `JWT_SECRET` (override dev defaults!)
   * `FRONTEND_URL` (your Heroku app URL, e.g. `https://<app>.herokuapp.com`)
   * `COOKIE_SECURE=true`
   * `MAIL_USERNAME`, `MAIL_PASSWORD`
   * `VITE_FIREBASE_*` keys from `.env.example`
   * Optional initial admin bootstrap: `ADMIN_BOOTSTRAP_EMAIL`, `ADMIN_BOOTSTRAP_PASSWORD`
   * Optional server-side FCM push delivery: `FIREBASE_SERVICE_ACCOUNT_JSON`
3. **Capacity Monitoring:**
   * Admins automatically receive an in-dashboard advisory popup a few seconds after logging in if the 512 MB dyno approaches memory, concurrency, or active listing thresholds, recommending an upgrade to **Heroku Standard-2X (1 GB RAM)**.
4. **Load & Memory Simulation:**
   ```bash
   npm run build
   ./lovethyneighbor-backend/mvnw -f pom.xml -DskipTests clean package
   npm run test:heroku-load
   ```

## 👨‍💻 Developer Instructions

## 👥 Team Members

## 📄 License

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

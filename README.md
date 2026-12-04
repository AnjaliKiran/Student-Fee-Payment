# Student Fee Payment

The Academic ERP fee portal lets students view their assigned bills, pay a selected
bill in instalments, and see each payment and the remaining balance. Finance
administrators can review bills and their instalments across students.

## Run the local demo

Requirements are Java 17+ and Node.js 20.19+ or 22.12+.
The included Maven Wrapper downloads Maven on first use.

Run the backend in a terminal from the project folder.

```powershell
cd backend
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=demo"
```

Run the frontend in a second terminal from the project folder.

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Open http://localhost:5173. Use the demo buttons to switch between Aanya Rao,
Rohan Shah, and the finance administrator. Spring Boot listens on port 8080.
If you already have the packaged JAR, run it from the backend directory with `java -jar target/student-fees-1.0.0.jar --spring.profiles.active=demo`.
The demo profile binds the API to loopback. Vite proxies API traffic to keep the
session cookie and CSRF token on the same browser origin. H2 stores records in
`backend/data/` when the backend runs from that directory. The demo seed preserves
existing payments across restarts. Payments are simulated and recorded in H2.

Build the frontend with `npm.cmd run build` and the backend with `.\mvnw.cmd clean package`
from their respective directories. The frontend build goes to `frontend/dist`.
To serve the build separately, route `/api/*` on the same public origin to Spring
Boot and configure the matching Google redirect URI. Use HTTPS and set
`FEE_SECURE_COOKIE=true` for HTTPS deployments.

## Configure Google OAuth and role access

1. Create a Google OAuth client of type **Web application**. Add
   `http://localhost:5173/api/auth/google/callback` to its authorized redirect
   URIs. If the app is in Testing mode, add both demo Google addresses as test
   users. [Google OAuth web server setup](https://developers.google.com/identity/protocols/oauth2/web-server)
2. Choose two distinct Google accounts. Use one for Admin and register the
   other in the database as a Normal User. To register a Google address on
   the existing Aanya demo row, first start the demo once to seed the database,
   then stop Spring Boot. Run the H2 shell from `backend` and execute the
   update below, substituting the student's verified Google address.

   ```powershell
   java -cp "$env:USERPROFILE/.m2/repository/com/h2database/h2/2.3.232/h2-2.3.232.jar" org.h2.tools.Shell -url "jdbc:h2:file:./data/student-fees" -user sa -password "" -sql "UPDATE Students SET email = 'student.google.address@gmail.com' WHERE roll_number = 'MT2026001'"
   ```

3. Set the backend environment and start it with the default profile, using
   the same directory and database. Supply your real OAuth client and account
   values in place of the examples.

   ```powershell
   $env:GOOGLE_CLIENT_ID = 'your-client-id'
   $env:GOOGLE_CLIENT_SECRET = 'your-client-secret'
   $env:GOOGLE_REDIRECT_URI = 'http://localhost:5173/api/auth/google/callback'
   $env:FEE_ADMIN_EMAIL = 'admin.google.address@gmail.com'
   .\mvnw.cmd spring-boot:run
   ```

The portal verifies the Google email, matches a student account through
`Students.email`, and grants Admin only to the configured email when that email
does not belong to a student. Unknown accounts are denied. The default profile
hides the demo account buttons and disables the demo sign-in endpoint.

## Database design and viva

- [Database design PDF](docs/Student-Fee-Payment-Database-Design.pdf) contains the conceptual class diagram, relational mapping, and full SQL scripts.
- [Viva walkthrough](docs/VIVA.md) covers the normal flow, validation failures, both Google roles, and the files involved in feature changes.
- [Database scripts](backend/src/main/resources/db/) contain the executable CREATE, ALTER, and INSERT scripts.

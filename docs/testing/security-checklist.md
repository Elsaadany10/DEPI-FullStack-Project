# Security Review Checklist

Owned by **P1** (`T5.07`).

- [x] **No secrets in Git:** `appsettings.json` keeps `Jwt:Key` and `ConnectionStrings:DefaultConnection` empty; `appsettings.Example.json` has placeholder values; real secrets live in `dotnet user-secrets`.
- [x] **Fail-fast startup check:** `Program.cs` throws on startup if `Jwt:Key` is missing or shorter than 32 characters, or if `ConnectionStrings:DefaultConnection` is missing.
- [x] **Framework password hashing:** `AuthService`, `UserService`, and `DbInitializer` use `IPasswordHasher<User>` (`PasswordHasher<User>`).
- [x] **Access rule on every controller action:** Enforced via `AuthorizationAttributesTests` (`TC-SEC-03*`, `TC-SEC-04*`) checking `[Authorize(Policy = ...)]` or `[AllowAnonymous]`.
- [x] **CORS restricted by config:** `Cors:AllowedOrigins` allows only configured Live Server origins (`http://127.0.0.1:5500`, `http://localhost:5500`).
- [x] **No stack-trace leaks:** `ExceptionMiddleware` maps known exceptions and returns a generic `500` message on unhandled exceptions while logging details server-side only.
- [x] **Server-side validation:** DataAnnotations on DTOs plus business-rule validation in services (`BR-01`–`BR-25`), returning unified `ErrorResponse`.
- [x] **XSS prevention on frontend (`A22`):** All page scripts use `textContent` or `ui.escapeHtml(...)` before inserting dynamic values into `innerHTML`; no inline `<script>` tags or inline event handlers exist.
- [x] **No token/password logging:** Neither backend services nor frontend scripts log JWT tokens or plain passwords.

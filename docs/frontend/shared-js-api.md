# Shared JS API Contract

Published by P4 (`T2.05`, Section 7.7). All page scripts import from `js/shared/` and must not call `fetch` directly or modify shared files without a `shared-js-request` issue.

## 1. `config.js`
- `API_BASE_URL` (`string`): Base URL of the API (default `http://localhost:5255/api`; update if running the HTTPS launch profile on `https://localhost:7104/api`).
- `TOKEN_KEY` (`string`): `localStorage` key for the JWT (`'hm_token'`).
- `USER_KEY` (`string`): `localStorage` key for serialized `UserDto` (`'hm_user'`).
- `MOCKED_PREFIXES` (`string[]`): Path prefixes served from `mocks/*.json` during development (`[]` when mock mode is off).

## 2. `api.js`
- `class ApiError extends Error`: `{ status: number, message: string, errors: Record<string, string[]> | null }`.
- `api.get(path, query?)`: Sends `GET`, appends query string parameters, returns parsed JSON body.
- `api.post(path, body?)`: Sends `POST` JSON, returns parsed JSON body.
- `api.put(path, body?)`: Sends `PUT` JSON, returns parsed JSON body.
- `api.delete(path)`: Sends `DELETE`, returns `null` for `204` or parsed JSON.
- Behavior:
  - Attaches `Authorization: Bearer <token>` when a token is saved.
  - Throws `ApiError` on non-2xx responses using `{ status, message, errors }`.
  - Clears session and redirects to `login.html?returnUrl=...` on `401` (except for `auth/login` and `auth/register`).
  - Throws `ApiError(0, 'Cannot reach the server. Check that the API is running.', null)` on network failure.

## 3. `auth.js`
- `saveSession(token, user)`: Saves JWT and user object to `localStorage`.
- `getToken()`: Returns saved JWT string or `null`.
- `getUser()`: Returns parsed user object or `null`.
- `isLoggedIn()`: Returns `boolean`.
- `hasRole(...roles)`: Returns `true` if the logged-in user's role is in `roles`.
- `isStaff()`: Returns `true` for `Receptionist` or `Admin`.
- `requireLogin()`: Redirects to `login.html?returnUrl=...` if not logged in; returns `boolean`.
- `requireRole(...roles)`: Enforces login first, then renders a `403` access-denied panel if the user lacks any role in `roles`; returns `boolean`.
- `logout()`: Clears session and redirects to `login.html`.

## 4. `ui.js`
- `showAlert(container, type, message)`: Renders a Bootstrap alert (`role="alert"`).
- `toast(type, message)`: Displays an accessible toast notification (`role="status"`).
- `setLoading(container, on)`: Toggles `aria-busy` and spinner content inside `container`.
- `showEmpty(container, message, actionHtml?)`: Renders an empty-state box with optional CTA markup.
- `showFieldErrors(form, errors)`: Maps `errors` keys (`camelCase` input `name`) to `.is-invalid` and `.invalid-feedback`.
- `clearFieldErrors(form)`: Clears `.is-invalid` and `.invalid-feedback` messages on `form`.
- `confirm(message, options?)`: Opens a Bootstrap confirmation modal (`{ title, confirmText, cancelText, danger }`) and returns `Promise<boolean>`.
- `setButtonBusy(button, on)`: Disables button and displays `"Saving..."` while `on` is `true`.
- `formatMoney(n)`: Formats numbers as `EGP 1,200.00`.
- `formatDate(s)`: Formats `yyyy-MM-dd` or ISO date strings for display.
- `statusBadge(status)`: Returns `<span class="badge status-badge status-<lower>">...</span>`.
- `escapeHtml(text)`: Escapes HTML special characters to prevent XSS when building markup.

## 5. `layout.js`
- `render({ activeKey, title })`: Sets `document.title`, adds the skip-to-content link, renders the role-aware navbar (Visitor, Guest, Receptionist, Admin) with the `EN | عربي` language toggle and footer, and wires logout and language switching.

## 6. `i18n.js`
- `getLang()`, `setLang(lang)`, `toggleLang()`, `isRtl()`, `applyDocumentLang()`, `onLangChange(cb)`: Manages `hm_lang` (`'en'` | `'ar'`), sets `<html lang dir>`, and swaps `bootstrap.min.css` / `bootstrap.rtl.min.css`.
- `t(key, vars?)`, `localizeRoomType(rt)`, `formatDisplayDate(iso)`, `formatNights(n)`, `formatGuestsLabel(n)`: Complete EN/AR hospitality copy and localized date/plural helpers.

## 7. `date-picker.js`
- `createDateRangePicker({ container, checkInName, checkOutName, checkInValue, checkOutValue, allowPast, maxNights, compact, onChange })`: Custom dual/single-month date range picker with formatted date pills, night-count badge, range preview, RTL/LTR navigation, and synced hidden inputs.

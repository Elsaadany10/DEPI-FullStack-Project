# Accessibility Checklist

Owned by **P5 (UI/UX)** (`T5.06`, Section 7.9).

- [x] **Visible labels & error wiring:** Every form field uses a visible `<label for="...">` (no placeholder-only fields); required inputs are marked with `*` and `required`; server errors connect via `aria-describedby` in `ui.showFieldErrors`.
- [x] **Keyboard navigation & focus:** All interactive controls use native `<button>` or `<a>` elements; `:focus-visible` renders a `3px` gold (`#C8963E`) focus ring; Bootstrap modals trap focus and close on `Escape`.
- [x] **Color contrast & status labels:** Text tokens meet `>= 4.5:1` contrast (`#1E2430` on `#FFFFFF`/`#F7F5F0`, `#1E2430` on `#C8963E` gold buttons, `#8A6420` for gold text); statuses always display text labels inside `.status-badge`, never color alone.
- [x] **Semantic document structure:** `lang="en"` on `<html>`, one `<h1>` per page, ordered heading levels, unique `<title>`, and a `"Skip to content"` link targeting `#main-content`.
- [x] **Image alt text:** Room type cards include the room type name as `alt` text.
- [x] **Live announcements:** Alerts use `role="alert"` and toast notifications use `role="status"` with `aria-live="polite"`.

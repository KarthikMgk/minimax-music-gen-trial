Run the Playwright test suite and report results.

Steps:
1. Check if the dev server is running: `lsof -i :5173 | head -3`
   - If not running, start it: `npm run dev &` then wait for it to be ready
2. Run: `npm test -- --reporter=line`
3. Report:
   - Total: X passed / Y failed
   - For each failure: test name, expected vs actual, file:line
   - If all pass: confirm which test groups passed (toggle, step progress, etc.)

If tests fail unexpectedly:
- Check if the dev server is serving the latest build (Vite hot-reloads, but verify)
- Check browser console errors by re-running with `--reporter=verbose`
- If a test selector stopped matching, check if the relevant element's ID or class changed in `src/App.jsx`

Key test groups in `tests/app.spec.js`:
- Page load + basic UI (3 tests)
- Lyrics toggle show/hide (2 tests)
- Step progress with mocked API (3 tests — no real API key needed)

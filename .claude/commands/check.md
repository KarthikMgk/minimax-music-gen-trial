Full health check: verify the app builds and all tests pass.

Run these steps in order and stop if any fail:

**1. Type check / build**
```bash
npm run build 2>&1 | tail -20
```
Expected: build completes with no errors. Warnings about unused variables are ok; errors are not.

**2. Dev server**
Check `lsof -i :5173` — start with `npm run dev` if not running, wait for "ready" output.

**3. Tests**
```bash
npm test -- --reporter=line
```
Expected: all tests pass.

**4. Report**
```
✅ Build: OK
✅ Tests: N passed
```
or
```
❌ Build: [error summary]
❌ Tests: N failed — [names of failing tests]
```

If anything fails, diagnose and fix before reporting done.

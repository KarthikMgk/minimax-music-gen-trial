Run a security review of the current branch's pending changes.

Use the `security-review` skill to perform a structured review, then add the following project-specific checks:

**API key exposure**
- Is `VITE_MINIMAX_API_TOKEN` referenced anywhere other than `src/api/minimax.js` and `.env`?
- Is the token ever logged, included in error messages, or returned to the UI?
- Check: `git diff main...HEAD | grep -i 'token\|api_key\|secret\|Bearer'`

**Sensitive data in commits**
- Run `git diff main...HEAD -- .env` — if anything shows, flag it immediately
- Check for any hardcoded credentials or tokens in source files

**Client-side API calls**
- This app calls Minimax APIs directly from the browser (by design)
- Verify no new external API calls bypass `src/api/minimax.js`
- Verify all API responses are validated via `base_resp.status_code` before use

**DOM injection / XSS**
- Check for any React props that bypass the virtual DOM to set raw HTML
- Check for any places where API response data (lyrics, error messages) is rendered without escaping
- Lyrics text returned from the API must be treated as untrusted content — render as text, not HTML

**Dependency security**
- Run `npm audit` and report any high or critical vulnerabilities
- Flag any new `npm install` in recent commits

**Report format:**
- 🔴 Critical / 🟡 High / 🟢 Low risk findings
- File:line reference for each finding
- Recommended fix for each issue
- Overall risk rating: Low / Medium / High / Critical

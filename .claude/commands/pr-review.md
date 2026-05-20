Review the current branch's changes against main before merging.

Steps:
1. Run `git diff main...HEAD --stat` to see what changed
2. Run `git log main..HEAD --oneline` to see commits
3. Run `npm test -- --reporter=line` to verify all tests pass
4. Review the diff for:

**Correctness**
- Does the implementation match the stated intent of each commit?
- Are there any logic bugs or off-by-one errors?
- Are all code paths handled (happy path + error cases)?

**Security** (see /security-review for a deeper pass)
- Any secrets, tokens, or credentials accidentally committed?
- Any new `fetch` calls that bypass `src/api/minimax.js`?
- Any user input passed unsanitized to the DOM or API?

**Code quality**
- Do all new styles use CSS custom properties (never hardcoded hex)?
- Are all new API calls in `src/api/minimax.js`?
- Are there any commented-out blocks, TODO comments, or console.log statements left in?
- Does new code follow existing patterns in the file?

**Tests**
- Do the new Playwright tests actually verify behavior (not just UI presence)?
- Are API calls mocked with `page.route()` so tests don't require a real API key?
- Are selectors stable (IDs or semantic class names, not positional)?

**Report format:**
- ✅ Ready to merge / ⚠️ Merge with fixes / ❌ Do not merge
- List any issues with file:line references
- Note what's working well

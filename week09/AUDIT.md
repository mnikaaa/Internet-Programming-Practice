# Security audit of my project (ClubDues)

Run the 8 checks from the handout on my own app. Fill one row per problem found.
Write "none found" with the check or command you used for the checks that are clean.

| # | Problem | Where | Attack | Fix | Test |
| --- | --- | --- | --- | --- | --- |
| 1 | SQL injection ($queryRawUnsafe / $executeRawUnsafe with user input) | | | | |
| 2 | Mass assignment (client chooses role, owner id, ...) | | | | |
| 3 | IDOR (user A reads or changes user B's data by changing an id) | | | | |
| 4 | Private field in a response (password hash, ...) | | | | |
| 5 | XSS (v-html with user-written data) | | | | |
| 6 | Secret in the code or in the Git history | | | | |
| 7 | Helmet, login rate limit, CORS for my front end only, no stack traces | | | | |
| 8 | npm audit (api and web) | | | | |

## Commands I used

    git grep -nE "queryRawUnsafe|executeRawUnsafe"
    git grep -n "v-html"
    git log -p | grep -i secret
    cd api && npm audit
    cd web && npm audit

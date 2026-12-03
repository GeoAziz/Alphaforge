# AlphaForge Local Dev Credentials (`alpha-forge-37865`)

> **Local/Dev Only** — Seeded by `backend/scripts/seed_roles_and_strategies.py`.

| Email | Role | Password |
| :--- | :--- | :--- |
| `admin@alphaforge.local` | `administrator` | `AlphaForgeDev!2026` |
| `reviewer@alphaforge.local` | `marketplace_reviewer` | `AlphaForgeDev!2026` |
| `creator1@alphaforge.local` | `creator` | `AlphaForgeDev!2026` |
| `creator2@alphaforge.local` | `creator` | `AlphaForgeDev!2026` |
| `subscriber1@alphaforge.local` | `subscriber` | `AlphaForgeDev!2026` |
| `subscriber2@alphaforge.local` | `subscriber` | `AlphaForgeDev!2026` |

## Get a Firebase ID Token for `curl`
```bash
ID_TOKEN=$(curl -s -X POST \
  "https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=AIzaSyBGcxMUlpU8TWHwL3uE4WMpw0czh5VlzXE" \
  -H "Content-Type: application/json" \
  -d '{"email":"creator1@alphaforge.local","password":"AlphaForgeDev!2026","returnSecureToken":true}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['idToken'])")
```

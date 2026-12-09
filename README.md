# Strativa website

Every version of the Strativa scroll-world site (Three.js + Vite), one branch each.
Each branch keeps that version's own git history, plus a last commit with the work that
was uncommitted on the server on 2026-12-09.

| Branch | Server folder | What it is |
|---|---|---|
| `original` | `/root/strativa` | First build: "The Right One" (no git history, snapshot) |
| `v3` | `/root/v3` (port 5174) | "From Uncertainty to Certainty": ten-chapter continuous scroll-world |
| `v4` | `/root/v4` (port 5176) | "The Right One": 11-chapter cinematic scroll-world |
| `v4-carbon` | `/root/v4-carbon` (port 5177) | v4 with the carbon look; diverged from v4 after 2026-07-09 |
| `v4-backup-2026-07-06` | `/root/v4-backup-2026-07-06` | Backup of v4 before 6 Jul 2026 (snapshot) |
| `v5` | `/root/v5` | V2 build mid-pivot |

Not included: `node_modules/`, `dist/`, `shots/` (screenshots), logs, `.env` files.

## Run any branch
```
git checkout v4-carbon
npm install
npx vite --host 127.0.0.1     # keep dev servers off the public interface
```

# scholarship-students-web

The website of the Afro-Child Caregivers Foundation (ACCF). Students can compare the Bronze, Silver, Gold and Platinum scholarship packages, apply online, and check their application with a reference and phone number. Schools, volunteers, members and SME applicants have forms too. ACCF staff read and answer everything at `/staff`.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.18 or newer.

```
npm install
npm run build
npm start                # opens on http://localhost:3000
```

To use the staff area, copy `.env.example` to a new file named `.env` and set `ACCF_STAFF_PASSWORD` in it.

While changing the code, run `npm run dev:server` in one terminal and `npm run dev` in another, then open the address the second one prints. `npm test` runs the checks.

## Where things are

- `src/content.ts`: package amounts, rules, programmes and other wording
- `shared/forms.ts`: every form, its questions and its limits
- `server/`: receives forms, stores them in one SQLite file, and runs staff sign-in
- `npm run build:demo`: makes `dist-demo/index.html`, a single-file copy for showing people. It has no server, so nothing sent in it reaches ACCF.

## Before going live

- Host it somewhere that runs Node.js with a disk that survives restarts, and point `DATABASE_PATH` at that disk. Back the file up: it holds personal details, including those of children.
- Set `TRUST_PROXY=1` if the host puts one proxy in front of the site.
- All staff share one password. Change it when someone leaves.

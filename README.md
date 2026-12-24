# scholarship-students-web

The website of the Afro-Child Caregivers Foundation (ACCF). Students can compare the Bronze, Silver, Gold and Platinum scholarship packages, apply online, and check their application with a reference and phone number. Schools, volunteers, members and SME applicants have forms too. ACCF staff read and answer everything at `/staff`.

This branch has a design in the style of spironet.com. The words, pictures and logo are ACCF's own.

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
- `src/pages/EduLoan.tsx`: the Edu-Loan page. ACCF has not set its loan terms yet, and the page says so
- `src/contact.ts`: phone numbers, email, social links and office address. An empty address is not shown
- `shared/forms.ts`: every form, its questions and its limits
- `src/assets/`: the pictures. They are 3D pictures made for this site, so nobody else owns them. Put real ACCF photos in their place under the same file names. The map outline of Nigeria in `src/map.ts` comes from Natural Earth, which is in the public domain.
- `server/`: receives forms, stores them in one SQLite file, and runs staff sign-in
- `npm run build:demo`: makes `dist-demo/index.html`, a single-file copy for showing people. It has no server, so nothing sent in it reaches ACCF.

## Before going live

- Host it somewhere that runs Node.js with a disk that survives restarts, and point `DATABASE_PATH` at that disk. Back the file up: it holds personal details, including those of children.
- Set `TRUST_PROXY=1` if the host puts one proxy in front of the site.
- All staff share one password. Change it when someone leaves.

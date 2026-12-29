# scholarship-students-web

The website of the Afro-Child Caregivers Foundation (ACCF). Students can compare the Bronze, Silver, Gold and Platinum scholarship packages, apply online, and check their application with a reference and phone number. Schools, volunteers, members and SME applicants have forms too. ACCF staff run the site from the admin console at `/admin`.

This branch has a design in the style of spironet.com. The words, pictures and logo are ACCF's own.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.18 or newer.

```
npm install
npm run build
npm start                # opens on http://localhost:3000
```

To use the admin console, copy `.env.example` to a new file named `.env` and set `ACCF_STAFF_PASSWORD` in it. Then open `/admin` and sign in with the username `owner` and that password.

While changing the code, run `npm run dev:server` in one terminal and `npm run dev` in another, then open the address the second one prints. `npm test` runs the checks.

## The admin console

- **Entries:** scholarship applications, Edu-Loan requests, exhibition entries, members, volunteers and messages. Staff set a status, write to the person, keep a private note and record whether the subscription fee has been paid.
- **Website:** package amounts, fees and wording, exhibition dates, Edu-Loan terms, contact details, an announcement, and which forms are open.
- **Team:** an account for each person, roles that decide what each person can see and do, and a record of who changed what.

A role gives each area its own level: nothing, see only, see and answer (or change), and for entries also delete. The console starts with roles for scholarships, Edu-Loans, exhibitions, messages, the website, and all entries. The owner and admins can change them, add more, and give each account one. Only they can manage roles and accounts. The server checks the role on every request, so a change works at once.

The site takes no payments. Fees are marked as paid by hand.

## Where things are

- `shared/settings.ts`: everything the console can change, with its starting values and checks
- `src/pages/admin/`: the console
- `src/content.ts`: programmes, exhibitions and other wording
- `src/pages/EduLoan.tsx`: the Edu-Loan page. It says the loan terms are not ready until someone writes them in the console
- `shared/access.ts`: the areas, levels and first roles of the console
- `shared/forms.ts`: every form, its questions and its limits
- `src/assets/`: the pictures. They are 3D pictures made for this site, so nobody else owns them. Put real ACCF photos in their place under the same file names. The map outline of Nigeria in `src/map.ts` comes from Natural Earth, which is in the public domain.
- `server/`: receives forms, stores them in one SQLite database, and runs staff sign-in
- `worker/`: runs `server/` on Cloudflare
- `npm run build:demo`: makes `dist-demo/index.html`, a single-file copy for showing people. It has no server, so nothing sent in it reaches ACCF.

## The preview people can open

`npm run build:preview` makes the copy at https://ebuks247.github.io/scholarship-students-web/. GitHub rebuilds it each time `main` changes. It has no server: the forms and the foot of each page say it is a preview, forms reach nobody, and the console shows only samples. It needs GitHub Pages turned on, with "GitHub Actions" as the source. On a free GitHub account that works only while the repository is public.

## Hosting on Cloudflare

The site runs as one Cloudflare Worker. `worker/index.ts` starts the same server code as on your computer, and keeps the entries in a Durable Object, which is Cloudflare's own SQLite database. `wrangler.jsonc` holds the settings.

- `npm run dev:cloudflare` runs it on your computer the way Cloudflare does. For staff sign-in there, put `ACCF_STAFF_PASSWORD=...` in a file named `.dev.vars`.
- `npm run deploy` builds the site and puts it online.
- Set `ACCF_STAFF_PASSWORD` (12 characters or more) as a secret of the Worker, in the Cloudflare dashboard under Settings, Variables and Secrets. Until then, owner sign-in is off. Changing it signs everyone out.
- Never delete the Worker or its Durable Object: the entries are inside it.

## Before going live

- To host it somewhere else, choose a host that runs Node.js with a disk that survives restarts, and point `DATABASE_PATH` at that disk. Set `TRUST_PROXY=1` if the host puts one proxy in front of the site.
- Back the data up: it holds personal details, including those of children.
- Keep the owner password for the owner. Give everyone else an account in the console, and turn it off when they leave.

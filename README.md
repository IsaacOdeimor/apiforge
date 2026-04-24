# APIForge

A Postman-style REST client built with Next.js and TypeScript.

APIForge lets you create collections, send API requests, manage environments, chain requests together, inspect responses, and generate TypeScript types from JSON responses.

## Why I built it

I wanted to understand what goes into the tools developers use every day, especially API clients like Postman. So I built my own version with the parts I care about most: fast request testing, clean response viewing, environments, request history, and type generation.

This was also a good way to work through product decisions around developer experience, UI layout, state, and backend request execution.

## What it does

- Create and manage request collections
- Send REST requests with headers, body, auth, and params
- Use environment variables like `{{baseUrl}}`
- Chain requests by pulling values from earlier responses
- View formatted JSON responses with headers and timing
- Generate TypeScript interfaces from JSON responses
- Export requests as `curl`, `fetch`, or `axios`
- Store request history locally

## Tech stack

- Next.js 14
- TypeScript
- Tailwind CSS + HeroUI
- Monaco Editor
- SQLite via `better-sqlite3`
- nanoid

## Run locally

```bash
git clone https://github.com/IsaacOdeimor/apiforge.git
cd apiforge
npm install
npm run dev
```

Open `http://localhost:3000`.

## Screenshots

| Request Builder | Response Viewer |
| --- | --- |
| ![Request builder](docs/builder.png) | ![Response viewer](docs/response.png) |

## Project structure

```txt
apiforge/
├── app/
│   ├── page.tsx          # main workspace
│   └── api/              # backend routes
├── lib/
│   ├── collections.ts    # collection/request CRUD
│   ├── environments.ts   # environment variables
│   ├── executor.ts       # request execution + snippets + type gen
│   └── db.ts             # SQLite setup
└── types/                # shared TypeScript types
```

## API routes

| Route | Purpose |
| --- | --- |
| `/api/collections` | collections CRUD |
| `/api/requests` | request CRUD |
| `/api/execute` | execute API calls server-side |
| `/api/environments` | environment management |
| `/api/history` | request history |
| `/api/snippets` | generate curl/fetch/axios snippets |

## Notes

The parts worth looking at are the request executor, environment interpolation, request chaining, and JSON-to-TypeScript generation. I built this as a real developer tool, not just a UI clone.

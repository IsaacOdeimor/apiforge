# ⚡ APIForge

[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org/)
[![HeroUI](https://img.shields.io/badge/HeroUI-2.x-blueviolet)](https://heroui.com/)
[![Monaco](https://img.shields.io/badge/editor-Monaco-blue)](https://microsoft.github.io/monaco-editor/)
[![SQLite](https://img.shields.io/badge/SQLite-better--sqlite3-green?logo=sqlite)](https://github.com/WiseLibs/better-sqlite3)
[![License](https://img.shields.io/badge/license-MIT-yellow)](LICENSE)

> Open source Postman alternative. Build, test, and chain REST API requests with Monaco editor, TypeScript type generation, and a beautiful three-panel UI.

## ✨ Features

- **📁 Collections** — Organize requests into named collections
- **⚡ Request Builder** — Method selector, URL bar, Monaco editor for JSON body
- **🔑 Authentication** — Bearer token, Basic Auth, API Key support
- **🔗 Request Chaining** — Use response from Request A as input to Request B (via JSON path)
- **🌍 Environments** — Dev/staging/prod variable sets (`{{baseUrl}}`, `{{token}}`)
- **📡 Response Viewer** — Formatted JSON, headers, timing, response size (Monaco)
- **🤖 TypeScript Types** — Auto-generate TS interfaces from JSON responses
- **📋 Code Snippets** — Export to curl, fetch, or axios code
- **📜 Request History** — Full history of all executed requests
- **🎨 HeroUI Components** — Navbar, Card, Input, Select, Tabs, Modal, Chip, Tooltip

## 📸 Screenshots

| Request Builder | Response with Types |
|----------------|---------------------|
| ![Builder](docs/builder.png) | ![Response](docs/response.png) |

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript 5 (strict) |
| UI | HeroUI v2 + Tailwind CSS |
| Editor | Monaco Editor (VS Code engine) |
| Database | SQLite via better-sqlite3 |
| IDs | nanoid |

## 🚀 Quick Start

```bash
git clone https://github.com/IsaacOdeimor/apiforge.git
cd apiforge
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## 🏗️ Architecture

```
apiforge/
├── lib/
│   ├── db.ts              # SQLite schema + connection
│   ├── collections.ts     # Collections + requests CRUD
│   ├── environments.ts    # Environment variables management
│   └── executor.ts        # HTTP request executor + type generator + snippets
├── types/index.ts         # TypeScript interfaces
└── app/
    ├── page.tsx           # Main 3-panel workspace
    ├── api/
    │   ├── collections/   # CRUD endpoints
    │   ├── requests/      # Request CRUD
    │   ├── execute/       # Execute HTTP requests (server-side proxy)
    │   ├── environments/  # Environment management
    │   ├── history/       # Request history
    │   └── snippets/      # Code snippet generation
```

## 🔌 API Reference

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/collections` | GET / POST | List / create collections |
| `/api/collections/:id` | GET / PUT / DELETE | Get / update / delete collection |
| `/api/requests` | POST | Create new request |
| `/api/requests/:id` | GET / PUT / DELETE | Manage a request |
| `/api/execute` | POST | Execute an HTTP request |
| `/api/environments` | GET / POST | List / create environments |
| `/api/environments/:id` | PUT / DELETE | Update / delete environment |
| `/api/history` | GET | Get request history |
| `/api/snippets` | POST | Generate code snippet (curl/fetch/axios) |

## 🔗 Request Chaining

Use a response value from one request as input to another:

1. In Request B, enable **Chain** tab
2. Set **JSON Path** to extract (e.g. `$.data.token`)
3. Set **Target Key** (e.g. `Authorization`)
4. Execute Request A first, then Request B — the value is injected automatically

## 🌍 Environments

Use `{{variable}}` syntax anywhere in URL, headers, or body:

```
URL: {{baseUrl}}/users/{{userId}}
Header: Authorization: Bearer {{token}}
```

Create environments in the top bar → "🌍 Environments".

## 📄 License

MIT © [Isaac Odeimor](https://github.com/IsaacOdeimor)

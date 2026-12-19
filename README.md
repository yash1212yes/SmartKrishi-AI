# SmartKrishi AI – Intelligent Multi-Agent Agriculture Assistant

Production-oriented multi-agent agriculture AI platform built with **Node.js**, **TypeScript**, **React**, **Tailwind CSS**, **OpenAI API**, **Model Context Protocol (MCP)**, and **PostgreSQL**.

## Architecture

```
User
  → React + Tailwind Dashboard (frontend/)
  → Express 5 REST API (src/backend/)
  → Main Orchestrator Agent (src/agents/orchestratorAgent.ts)
  → Specialized Agents (Crop Advisory, Weather, Soil Analysis, Market Intelligence, Farmer Management)
  → Real MCP Client over stdio (src/mcp/client/mcpClient.ts)
  → Standalone Agriculture MCP Server (src/mcp/servers/agricultureServer.ts)
  → Validated MCP Tools (src/tools/schemas.ts, src/tools/handlers.ts)
  → PostgreSQL (parameterized repositories) & External APIs (Open-Meteo / OpenWeatherMap / data.gov.in)
```

### Security Highlights
- All API keys (`OPENAI_API_KEY`, `DATABASE_URL`, `OPENWEATHER_API_KEY`, `DATA_GOV_API_KEY`) live strictly in `.env` on the backend and are never exposed to the React frontend.
- Zero AI-generated SQL: all database access uses parameterized `pg` queries inside typed repositories.
- Mutating MCP tools (`register_farmer`, `save_farming_recommendation`) are **intercepted** and require explicit user confirmation in the UI before executing against PostgreSQL.
- `helmet`, `cors`, `express-rate-limit`, and Zod validation protect all REST routes and MCP tool inputs.

---

## Project Structure

```
SMARTKRISHI_AI/
├── database/
│   ├── schema.sql           # 8 PostgreSQL tables, constraints, triggers, indexes
│   ├── seed.sql             # Idempotent realistic Indian agriculture sample data
│   ├── migrate.ts           # Applies schema.sql
│   └── seed.ts              # Loads seed.sql
├── src/
│   ├── config/env.ts        # Zod-validated environment configuration
│   ├── database/
│   │   ├── pool.ts          # PostgreSQL Pool & health check
│   │   └── repositories/    # Parameterized CRUD repositories
│   ├── tools/
│   │   ├── schemas.ts       # Shared Zod schemas & tool metadata
│   │   ├── handlers.ts      # Tool execution + soil analysis logic
│   │   └── external/        # Weather (OpenWeatherMap / Open-Meteo) & Agmarknet APIs
│   ├── mcp/
│   │   ├── servers/agricultureServer.ts   # Real standalone MCP Server (stdio)
│   │   └── client/mcpClient.ts            # Real MCP Client (StdioClientTransport)
│   ├── agents/              # Main Orchestrator + 5 specialized OpenAI agents
│   ├── backend/             # Express 5 app, middleware, routes, confirmation store
│   └── scripts/testMcp.ts   # End-to-end MCP client ↔ server stdio verification
└── frontend/                # React 19 + Vite + Tailwind CSS + Recharts dashboard
```

---

## MCP Tools

| Tool | Description | Requires Confirmation |
|---|---|---|
| `list_farmers` | Search and list registered farmer profiles | No |
| `get_farmer_details` | Fetch farmer profile, crops, soil records, recommendations | No |
| `register_farmer` | Register a new farmer in PostgreSQL | **Yes** |
| `get_crop_information` | Query crop catalog & farmer planting records | No |
| `get_weather_information` | Live weather, 5-day forecast & precautions | No |
| `get_soil_details` | Fetch soil lab reports & rule-based ratings | No |
| `get_market_prices` | Fetch mandi/APMC prices & trend comparison | No |
| `save_farming_recommendation` | Save AI recommendation to PostgreSQL | **Yes** |
| `get_farmer_recommendations` | Retrieve saved recommendation history | No |

---

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
npm --prefix frontend install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your credentials:
```bash
cp .env.example .env
```

Required / optional variables:
- `OPENAI_API_KEY`: **Required** for live multi-agent AI conversations (no fake/hardcoded responses are returned when unset).
- `OPENAI_MODEL`: Defaults to `gpt-4o-mini`.
- `DATABASE_URL`: **Required** for PostgreSQL persistence (e.g. `postgresql://postgres:password@localhost:5432/smartkrishi_ai`).
- `OPENWEATHER_API_KEY`: *Optional*. If omitted, the Weather Agent automatically uses the free, live **Open-Meteo** API.
- `DATA_GOV_API_KEY`: *Optional*. If set, fetches live Agmarknet mandi prices from `data.gov.in` alongside PostgreSQL records.

### 3. Set Up PostgreSQL
Create a PostgreSQL 13+ database named `smartkrishi_ai`, then run:
```bash
npm run db:setup
```
(This runs `database/schema.sql` and `database/seed.sql`.)

### 4. Test Real MCP Client ↔ Server Communication
```bash
npm run mcp:test
```
You should see all 9 MCP tools discovered over stdio, Zod input validation errors (`-32602`), and structured tool responses.

### 5. Run the Application
Terminal 1 (Backend + MCP Server):
```bash
npm run dev
```
Backend runs on `http://localhost:3001`.

Terminal 2 (React Dashboard):
```bash
npm run frontend:dev
```
Frontend runs on `http://localhost:5173` (proxies `/api` to `http://localhost:3001`).

### 6. Production Builds
```bash
npm run build
npm run frontend:build
npm start
```

---

## Example Prompts to Try in AI Assistant
- "Which crop is suitable for my land?"
- "What is the weather forecast for Kolhapur, Maharashtra?"
- "Show my farming records."
- "What is the current market price of sugarcane?"
- "Analyze my soil information."
- "Save a recommendation to apply organic compost before the next irrigation cycle."

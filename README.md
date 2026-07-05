# mini-agent

A tool-calling AI agent built from scratch — no LangChain, no LangGraph, no framework. Just the raw agent loop: the model decides which tool to call, Python executes it, and the result feeds back until the model has a complete answer.

Built as a hands-on precursor to a larger multi-agent capstone project, to understand how agentic AI actually works under the hood before relying on frameworks that abstract it away.

## What it does

Ask it something that needs real, live information — not just what an LLM already knows — and it figures out which tools to call, runs them, and gives you a natural answer using the real results.

Example:
> "What's the weather in Amsterdam, convert 100 EUR to INR, and tell me about Thomas Müller on Wikipedia"

The agent recognizes this needs three separate tool calls, runs each one, and combines the real results into one answer — while the UI shows exactly which tools were called and what they returned.

## Tools

| Tool | What it does | Data source |
|---|---|---|
| Calculator | Evaluates math expressions | Local |
| Weather | Current weather for any city worldwide | Open-Meteo |
| World clock | Current time for any city worldwide | Open-Meteo geocoding + timezone |
| Wikipedia | Full intro summary for any topic | Wikipedia REST/API |
| Currency converter | Live exchange rates between any two currencies | Frankfurter API |

All five are backed by real, unrestricted APIs — no hardcoded city lists or mock data.

## How it works

1. User sends a message
2. The model (Llama 3.1 8B via Groq) reads it and decides which tool(s), if any, it needs
3. The model doesn't run tools itself — it requests a tool call with specific arguments
4. Python executes the real function and returns the result
5. The result is sent back to the model
6. Steps 3–5 repeat until the model has everything it needs
7. The model gives a final, natural-language answer

This loop — decide → act → observe → repeat — is the same pattern every agentic framework (LangGraph, CrewAI, etc.) is built on top of.

## Tech stack

**Backend:** Python, FastAPI, Groq API (Llama 3.1 8B Instant)
**Frontend:** React, TypeScript, Tailwind CSS, lucide-react
**APIs:** Open-Meteo (weather + geocoding), Wikipedia, Frankfurter (currency)

## Screenshot

*(Add your screenshot here — e.g. `![Home_page](/Screenshots/Home_page.png)`)*

## Setup

### Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
source venv/bin/activate     # Mac/Linux

pip install -r requirements.txt
```

Create a `.env` file in `backend/`:

```
GROQ_API_KEY=your-groq-api-key-here
```

Run the server:

```bash
uvicorn main:app --reload
```

Backend runs at `http://127.0.0.1:8000`. Interactive API docs at `http://127.0.0.1:8000/docs`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

Both servers need to be running at the same time for the app to work.

## Project structure

```
mini-agent/
├── backend/
│   ├── tools.py       # The 5 tool functions
│   ├── agent.py        # The agent loop + tool schemas
│   ├── main.py          # FastAPI server
│   └── requirements.txt
│
└── frontend/
    └── src/
        ├── App.tsx
        └── AgentWorkspace.tsx   # Main UI: sidebar, chat feed, tool cards
```

## What I learned

Building the agent loop manually (before touching any framework) made the "black box" of agentic AI click — the model never executes anything itself, it only ever requests actions, and your own code is the only thing that actually touches the real world (APIs, calculations, file systems, etc). Frameworks like LangGraph and CrewAI are essentially this same loop, either drawn as a graph or extended to multiple cooperating agents.

## Notes

This is a learning project, not a production system. Model choice, error handling, and API usage are kept simple and unauthenticated where possible, to keep the focus on understanding the agent loop itself.

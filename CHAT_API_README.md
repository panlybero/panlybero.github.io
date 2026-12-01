# Chat API Specification

## Overview
The portfolio chat widget communicates with the Google ADK + FastAPI backend hosted on Google Cloud Run (`https://portfolio-chat-backend-1064111493675.us-central1.run.app`), with optional local override via `PUBLIC_CHAT_API_URL`.

## Endpoints

### 1. Streaming Chat — `POST /api/chat/stream` (Primary)
Returns `text/event-stream` Server-Sent Events with incremental tokens and live tool-use status updates.

**Request JSON:**
```json
{
  "sessionId": "optional-client-session-uuid",
  "messages": [
    { "role": "user", "content": "Where does Panagiotis work?" },
    { "role": "assistant", "content": "He is a Software Engineer & AI Researcher at Google..." }
  ],
  "currentMessage": "Tell me about his CASSANDRA paper"
}
```

**SSE Events:**
- `event: tool_start` — `{ "type": "tool_start", "tool": "read_paper", "label": "Reading CASSANDRA (2026)...", "paper_id": "cassandra-2026" }`
- `event: tool_end` — `{ "type": "tool_end", "tool": "read_paper" }`
- `event: token` — `{ "type": "token", "text": "..." }`
- `event: done` — `{ "type": "done", "text": "...", "tools_used": ["read_paper"] }`
- `event: error` — `{ "type": "error", "error": "..." }`

### 2. Synchronous Chat — `POST /api/chat` (Fallback)
Accepts the same request payload and returns:
```json
{
  "message": "...",
  "tools_used": ["read_paper"]
}
```

### 3. Transcript Submission — `POST /api/submit-transcript`
Called non-blockingly via `navigator.sendBeacon` / `fetch(..., { keepalive: true })` when a visitor hides or leaves the page after at least one user message. Queues server-side logging and deduplicated Gmail summary notifications.

### 4. Health Check — `GET /health`
Returns backend readiness, compiled paper count, active model, and current UTC timestamp.

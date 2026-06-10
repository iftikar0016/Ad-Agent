# 🚀 Trend-Driven Fintech Ad Agent

A premium, agentic web application that automatically monitors top financial YouTube creators for viral "engagement spikes," extracts their core narrative structures, and translates them into compliance-ready, high-converting ad scripts for **TikTok**, **Instagram Reels**, and **YouTube Shorts**. It also maintains a semantic **Swipe File** (vector database) of successful creator hooks using Pinecone Assistant.

---

## 🏗️ Repository Structure

*   **`/backend`**: FastAPI web server, Python ingestion scrapers, LangGraph orchestrators, and Pinecone vector database integrations.
*   **`/frontend`**: React + Vite web application styled with premium dark-mode glassmorphic CSS.

---

## 🛠️ Tech Stack & Key Technologies

*   **Frontend**: React (Vite, Lucide Icons, Vanilla HSL CSS).
*   **Backend Framework**: FastAPI (Uvicorn).
*   **Agentic Orchestrator**: LangGraph (StateGraph workflow for extraction $\rightarrow$ indexing $\rightarrow$ synthesis).
*   **LLM Provider**: **Groq API** running **Qwen 2.5 Coder 32B** for sub-second, structured JSON copywriting.
*   **Vector Database**: **Pinecone Assistant API** (enables document stream ingestion and semantic hook lookup).
*   **YouTube Scraper**: Keyless XML RSS scraper combined with oEmbed fallback (avoids Rate Limiting / API Quotas, fetching channel feeds in under 1.5 seconds).

---

## ⚡ Prerequisites

Make sure you have the following installed on your machine:
*   **Python 3.10+** (with `pip` and `venv`)
*   **Node.js v18+** (with `npm`)

---

## 🚀 Setup & Installation Instructions

Follow these steps to get both the backend and frontend up and running locally.

### 1. Backend Setup

1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```
2.  Create and activate a Python virtual environment:
    ```bash
    # Windows:
    python -m venv .venv
    .venv\Scripts\activate

    # macOS/Linux:
    python3 -m venv .venv
    source .venv/bin/activate
    ```
3.  Install the dependencies:
    ```bash
    pip install -r requirements.txt
    ```
4.  Configure the environment variables by opening or editing `backend/.env`:
    ```env
    # Groq API configuration
    GROQ_API_KEY="your-groq-api-key"
    GROQ_BASE_URL="https://api.groq.com/openai/v1"
    GROQ_MODEL="qwen-2.5-coder-32b"

    # Pinecone configuration
    PINECONE_API_KEY="your-pinecone-assistant-api-key"
    PINECONE_INDEX_NAME="fintech-ad-agent"

    # YouTube (Optional - the app automatically falls back to Keyless mode)
    YOUTUBE_API_KEY=""
    ```

### 2. Frontend Setup

1.  Navigate to the frontend directory:
    ```bash
    cd ../frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  (Optional) Ensure the API base URL in `src/utils/api.js` points to your backend instance (defaults to `http://127.0.0.1:8000/api`).

---

## 🚦 How to Run the App

You will need to run both the backend API and frontend dev server simultaneously.

### Start the Backend Server:
From the `backend` directory (with your virtual environment active):
```bash
python main.py
```
*   The API will be available at **`http://127.0.0.1:8000`**.
*   You can access the interactive API docs at `http://127.0.0.1:8000/docs`.

### Start the Frontend Server:
From the `frontend` directory:
```bash
npm run dev
```
*   The interface will be available at **`http://localhost:5173`** (or `http://localhost:5174` if port 5173 is in use).

---

## 🎯 How to Use the App

1.  **Monitor Creator Spikes**: Open the **Trend Report** dashboard to view breakout engagement spikes from monitored financial channels or track custom creator handles.
2.  **Adapt Viral Concepts**: Select any viral video and click **Adapt Concept** to load it into the **Ad Generator**.
3.  **Generate Scripts**: Input your product name, features, and brand voice, then click **Generate** to receive vertical video ad briefs complete with spoken copy, visual cues, and CTAs.
4.  **Query the Swipe File**: Browse the **Swipe File** tab to run semantic queries against viral hooks indexed in Pinecone.

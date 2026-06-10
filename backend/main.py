import os
import re
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import uvicorn
from dotenv import load_dotenv

from ingestion.youtube_tracker import YouTubeTracker
from ingestion.transcript_fetcher import TranscriptFetcher
from agent.graph import FintechAdAgent
from database.pinecone_client import PineconeClient

load_dotenv()

app = FastAPI(title="Trend-Driven Fintech Ad Agent API", version="1.0.0")

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For development; refine for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize clients
tracker = YouTubeTracker()
fetcher = TranscriptFetcher()
db = PineconeClient()
agent = FintechAdAgent(db=db)

# Curated list of finance creators for monitoring
DEFAULT_CREATORS = [
    {"name": "Graham Stephan", "handle": "@grahamstephan"},
    {"name": "Humphrey Yang", "handle": "@humphrey"},
    {"name": "Ali Abdaal", "handle": "@aliabdaal"},
    {"name": "Meet Kevin", "handle": "@MeetKevin"},
    {"name": "ClearValue Tax", "handle": "@ClearValueTax"}
]

class ProductBriefSchema(BaseModel):
    product_name: str
    description: str
    features: List[str]
    target_audience: str
    brand_voice: str

class GenerateRequestSchema(BaseModel):
    video_id: str
    title: str
    channel_title: str
    views: int
    spike_factor: float
    product_brief: ProductBriefSchema

class HookSaveSchema(BaseModel):
    video_id: str
    title: str
    channel_title: str
    hook_text: str
    category: str
    emotional_trigger: str
    views: int
    spike_factor: float

@app.get("/")
def read_root():
    return {"status": "online", "message": "Fintech Ad Agent Backend API is active."}

@app.get("/api/creators")
def get_monitored_creators():
    """Returns the list of monitored YouTube channels."""
    return DEFAULT_CREATORS

# Cache resolved channel IDs to avoid repeated HTTP lookups
_channel_id_cache = {}

def _fetch_channel_data(creator):
    """Fetches videos for a single creator. Runs in thread pool."""
    handle = creator["handle"]
    
    # Check cache first
    if handle in _channel_id_cache:
        channel_id = _channel_id_cache[handle]
    else:
        channel_id = tracker.get_channel_id_by_handle(handle)
        if channel_id:
            _channel_id_cache[handle] = channel_id
    
    if not channel_id:
        return [], []
    
    videos = tracker.get_recent_videos(channel_id, max_results=10)
    spikes = tracker.detect_spikes(videos, threshold_multiplier=2.2)
    return videos, spikes

@app.get("/api/trends")
def get_trends(channel_handle: Optional[str] = None):
    """Fetches recent videos for tracked channels and flags engagement spikes."""
    from concurrent.futures import ThreadPoolExecutor, as_completed
    
    creators = [{"handle": channel_handle}] if channel_handle else DEFAULT_CREATORS
    
    all_videos = []
    all_spikes = []
    
    # Fetch all channels concurrently
    with ThreadPoolExecutor(max_workers=5) as executor:
        futures = {executor.submit(_fetch_channel_data, c): c for c in creators}
        for future in as_completed(futures):
            try:
                videos, spikes = future.result(timeout=15)
                all_videos.extend(videos)
                all_spikes.extend(spikes)
            except Exception as e:
                print(f"Error fetching channel data: {e}")
        
    return {
        "videos": all_videos,
        "spikes": all_spikes,
        "total_monitored": len(creators)
    }

@app.get("/api/video-details")
def get_video_details(url_or_id: str):
    """Fetches details for a single YouTube video by URL or ID."""
    import requests as req
    
    video_id = url_or_id
    if "youtube.com" in url_or_id or "youtu.be" in url_or_id:
        # Standard YouTube URL video-id extraction regex
        match = re.search(r"(?:v=|\/)([0-9A-Za-z_-]{11})", url_or_id)
        if match:
            video_id = match.group(1)
    
    # Try YouTube Data API first if available
    if tracker.youtube:
        try:
            response = tracker.youtube.videos().list(
                part="snippet,statistics",
                id=video_id
            ).execute()
            items = response.get("items", [])
            if items:
                item = items[0]
                snippet = item["snippet"]
                stats = item["statistics"]
                return {
                    "video_id": video_id,
                    "title": snippet["title"],
                    "description": snippet["description"],
                    "published_at": snippet["publishedAt"],
                    "views": int(stats.get("viewCount", 0)),
                    "likes": int(stats.get("likeCount", 0)),
                    "comments": int(stats.get("commentCount", 0)),
                    "channel_title": snippet["channelTitle"],
                    "spike_factor": 1.0
                }
        except Exception as e:
            print(f"YouTube API video details failed: {e}. Falling back to keyless scraper.")
    
    # Keyless fallback: scrape oEmbed + watch page for real video metadata
    try:
        # Get title and channel via oEmbed
        oembed_url = f"https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v={video_id}&format=json"
        headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"}
        oembed_res = req.get(oembed_url, headers=headers, timeout=5)
        
        title = "Unknown Title"
        channel_title = "Unknown Channel"
        if oembed_res.status_code == 200:
            oembed_data = oembed_res.json()
            title = oembed_data.get("title", title)
            channel_title = oembed_data.get("author_name", channel_title)
        
        # Get views from watch page
        views = tracker._get_video_views_keyless(video_id) if hasattr(tracker, '_get_video_views_keyless') else 0
        
        return {
            "video_id": video_id,
            "title": title,
            "description": "",
            "published_at": "",
            "views": views,
            "likes": int(views * 0.03),
            "comments": int(views * 0.002),
            "channel_title": channel_title,
            "spike_factor": 1.0
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch video details: {str(e)}")

@app.post("/api/generate-concept")
def generate_concept(request: GenerateRequestSchema):
    """Retrieves transcripts, analyzes patterns, and generates compliance-checked fintech ad scripts."""
    video_id = request.video_id
    
    # 1. Fetch transcript (auto-falls back to mock if needed)
    transcript = fetcher.get_transcript(video_id)
    if not transcript:
        # If no transcript is available, we try to fetch a short segment or use description
        transcript = fetcher.get_transcript_segments(video_id)
        if not transcript:
            raise HTTPException(
                status_code=422,
                detail={
                    "code": "TRANSCRIPT_UNAVAILABLE",
                    "message": "Could not retrieve a transcript for this video.",
                    "video_id": video_id,
                    "reasons": [
                        "Captions may be disabled or unavailable.",
                        "The video may be private, age-restricted, or region-restricted.",
                        "YouTube may not have finished processing captions yet."
                    ],
                },
            )
            
    # 2. Package metadata
    metadata = {
        "video_id": request.video_id,
        "title": request.title,
        "channel_title": request.channel_title,
        "views": request.views,
        "spike_factor": request.spike_factor
    }
    
    # 3. Trigger LangGraph Agent Workflow
    try:
        agent_brief = request.product_brief.dict()
        result = agent.run(
            raw_transcript=transcript,
            video_metadata=metadata,
            product_brief=agent_brief
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Agent workflow error: {str(e)}")

@app.get("/api/swipe-file")
def get_swipe_file(category: Optional[str] = None):
    """Retrieves viral hooks stored in Pinecone."""
    # We query Pinecone with a generic search term, or it returns mock records if database is empty/mock
    results = db.query_similar_hooks("finance tip", top_k=20, category=category)
    return results

@app.post("/api/swipe-file")
def save_to_swipe_file(hook: HookSaveSchema):
    """Saves a hook manually to the vector database."""
    success = db.upsert_hook(
        video_id=hook.video_id,
        title=hook.title,
        channel_title=hook.channel_title,
        hook_text=hook.hook_text,
        category=hook.category,
        emotional_trigger=hook.emotional_trigger,
        views=hook.views,
        spike_factor=hook.spike_factor
    )
    if not success:
        raise HTTPException(status_code=500, detail="Failed to save hook to database.")
    return {"status": "success", "message": "Hook saved to swipe file."}

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8000))
    host = os.getenv("HOST", "127.0.0.1")
    uvicorn.run("main:app", host=host, port=port, reload=True)

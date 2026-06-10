import os

import re
import xml.etree.ElementTree as ET
import numpy as np
import requests
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from dotenv import load_dotenv

load_dotenv()

class YouTubeTracker:
    # Pre-resolved channel IDs for default monitored finance creators
    # This avoids HTTP lookups on every dashboard load
    KNOWN_CHANNELS = {
        "@grahamstephan": "UCV6KDgJskWaEckne5aPA0aQ",
        "@humphrey": "UCFBpVaKCC0ajGps1vf0AgBg",
        "@aliabdaal": "UCoOae5nYA7VqaXzerajD0lg",
        "@meetkevin": "UCUvvj5lwue7PspotMDjk5UA",
        "@clearvaluetax": "UCfDF3O--fHpa0dTmYRvZjmg",
    }

    def __init__(self, api_key: str = None):
        self.api_key = api_key or os.getenv("YOUTUBE_API_KEY")
        self.youtube = None
        
        # Runtime cache for custom channel handle lookups
        self._channel_cache = dict(self.KNOWN_CHANNELS)
        
        # Check if the API key looks like a Client ID (which is invalid for direct API calls)
        is_client_id = self.api_key and ("apps.googleusercontent.com" in self.api_key or self.api_key.startswith("58814"))
        
        if self.api_key and not is_client_id:
            try:
                self.youtube = build("youtube", "v3", developerKey=self.api_key)
                print("YouTube API Client initialized successfully.")
            except Exception as e:
                print(f"Failed to initialize YouTube API client: {e}. Falling back to Keyless Scraping.")
        else:
            if is_client_id:
                print("YOUTUBE_API_KEY in .env is a Google OAuth Client ID, not an API Key. Using Keyless Scraper.")
            else:
                print("YOUTUBE_API_KEY missing. Using Keyless Scraper.")

    def get_channel_id_by_handle(self, handle: str) -> str:
        """Resolves a channel handle (e.g., @grahamstephan) to a channel ID.
        Uses the YouTube API if available, otherwise falls back to a public page scrape.
        """
        # Check the pre-resolved + runtime cache first (case-insensitive)
        cache_key = handle.lower().strip()
        if not cache_key.startswith("@"):
            cache_key = f"@{cache_key}"
        if cache_key in self._channel_cache:
            return self._channel_cache[cache_key]
        
        if not self.youtube:
            cid = self._get_channel_id_keyless(handle)
            if cid:
                self._channel_cache[cache_key] = cid
                return cid
            return ""
        
        try:
            clean_handle = handle.replace("@", "")
            response = self.youtube.search().list(
                q=clean_handle,
                type="channel",
                part="id",
                maxResults=1
            ).execute()
            
            items = response.get("items", [])
            if items:
                cid = items[0]["id"]["channelId"]
                self._channel_cache[cache_key] = cid
                return cid
            
            # Fallback if search items empty
            cid = self._get_channel_id_keyless(handle)
            if cid:
                self._channel_cache[cache_key] = cid
                return cid
        except Exception as e:
            print(f"YouTube API error on channel ID search: {e}. Trying keyless search...")
            cid = self._get_channel_id_keyless(handle)
            if cid:
                self._channel_cache[cache_key] = cid
                return cid
                
        return ""

    def get_recent_videos(self, channel_id: str, max_results: int = 15) -> list:
        """Fetches metadata and view counts for the most recent videos of a channel.
        Falls back to RSS feed parsing if API client is not configured.
        """
        if not self.youtube:
            return self._get_recent_videos_keyless(channel_id, max_results)

        try:
            # 1. Get the uploads playlist ID for the channel
            channel_response = self.youtube.channels().list(
                part="contentDetails",
                id=channel_id
            ).execute()

            items = channel_response.get("items", [])
            if not items:
                return self._get_recent_videos_keyless(channel_id, max_results)
            
            uploads_playlist_id = items[0]["contentDetails"]["relatedPlaylists"]["uploads"]

            # 2. Get playlist items (recent videos)
            playlist_response = self.youtube.playlistItems().list(
                part="snippet,contentDetails",
                playlistId=uploads_playlist_id,
                maxResults=max_results
            ).execute()

            video_items = playlist_response.get("items", [])
            if not video_items:
                return []

            video_ids = [item["contentDetails"]["videoId"] for item in video_items]

            # 3. Get detailed stats (views, likes, comments)
            stats_response = self.youtube.videos().list(
                part="statistics,snippet",
                id=",".join(video_ids)
            ).execute()

            videos = []
            for item in stats_response.get("items", []):
                snippet = item["snippet"]
                stats = item["statistics"]
                videos.append({
                    "video_id": item["id"],
                    "title": snippet["title"],
                    "description": snippet["description"],
                    "published_at": snippet["publishedAt"],
                    "views": int(stats.get("viewCount", 0)),
                    "likes": int(stats.get("likeCount", 0)),
                    "comments": int(stats.get("commentCount", 0)),
                    "channel_title": snippet["channelTitle"]
                })
            return videos

        except Exception as e:
            print(f"Error fetching channel videos via API: {e}. Trying keyless RSS scraper...")
            return self._get_recent_videos_keyless(channel_id, max_results)

    def detect_spikes(self, videos: list, threshold_multiplier: float = 2.5) -> list:
        """Detects videos with an anomalous spike in views.
        Calculates the median views of the set, and filters videos exceeding the threshold multiplier.
        """
        if not videos:
            return []

        view_counts = [v["views"] for v in videos]
        median_views = float(np.median(view_counts))
        
        spiked_videos = []
        for video in videos:
            views = video["views"]
            if median_views > 0:
                spike_factor = views / median_views
            else:
                spike_factor = 1.0

            video_with_stats = video.copy()
            video_with_stats["median_channel_views"] = median_views
            video_with_stats["spike_factor"] = round(spike_factor, 2)
            
            # Filter spiked videos with more than 5k views to avoid false-triggering small metrics
            if spike_factor >= threshold_multiplier and views > 5000:
                spiked_videos.append(video_with_stats)

        return sorted(spiked_videos, key=lambda x: x["spike_factor"], reverse=True)

    def _get_channel_id_keyless(self, handle: str) -> str:
        """Helper to resolve a YouTube channel handle to ID by parsing YouTube's public page."""
        try:
            clean_handle = handle.strip()
            if not clean_handle.startswith("@"):
                clean_handle = f"@{clean_handle}"
            url = f"https://www.youtube.com/{clean_handle}"
            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
                "Accept-Language": "en-US,en;q=0.9"
            }
            res = requests.get(url, headers=headers, timeout=10)
            if res.status_code == 200:
                patterns = [
                    r'itemprop="channelId" content="([^"]+)"',
                    r'meta itemprop="identifier" content="([^"]+)"',
                    r'"browseId":"(UC[a-zA-Z0-9_-]{22})"',
                    r'youtube.com/channel/(UC[a-zA-Z0-9_-]{22})',
                    r'"channelId":"(UC[a-zA-Z0-9_-]{22})"'
                ]
                for pattern in patterns:
                    match = re.search(pattern, res.text)
                    if match:
                        return match.group(1)
        except Exception as e:
            print(f"Keyless channel ID search failed for {handle}: {e}")
        return ""

    def _get_recent_videos_keyless(self, channel_id: str, max_results: int = 15) -> list:
        """Helper to fetch recent video metadata from YouTube's public RSS feed."""
        try:
            url = f"https://www.youtube.com/feeds/videos.xml?channel_id={channel_id}"
            headers = {"User-Agent": "Mozilla/5.0"}
            res = requests.get(url, headers=headers, timeout=10)
            if res.status_code != 200:
                return []
                
            root = ET.fromstring(res.text)
            namespace = {
                'atom': 'http://www.w3.org/2005/Atom', 
                'yt': 'http://www.youtube.com/xml/schemas/2015',
                'media': 'http://search.yahoo.com/mrss/'
            }
            
            videos = []
            entries = root.findall('atom:entry', namespace)[:max_results]
            
            for entry in entries:
                video_id = entry.find('yt:videoId', namespace).text
                title = entry.find('atom:title', namespace).text
                published = entry.find('atom:published', namespace).text
                channel_title = root.find('atom:title', namespace).text
                
                # Fetch views directly from media:group -> media:community -> media:statistics
                views = 0
                media_group = entry.find('media:group', namespace)
                if media_group is not None:
                    media_community = media_group.find('media:community', namespace)
                    if media_community is not None:
                        media_statistics = media_community.find('media:statistics', namespace)
                        if media_statistics is not None:
                            views_str = media_statistics.attrib.get('views', '0')
                            if views_str.isdigit():
                                views = int(views_str)
                                
                if views == 0:
                    # Fallback to keyless watch page check if XML view tag is missing
                    views = self._get_video_views_keyless(video_id)
                
                videos.append({
                    "video_id": video_id,
                    "title": title,
                    "description": "",
                    "published_at": published,
                    "views": views,
                    "likes": int(views * 0.03),
                    "comments": int(views * 0.002),
                    "channel_title": channel_title
                })
            return videos
        except Exception as e:
            print(f"Keyless video fetching failed for {channel_id}: {e}")
        return []

    def _get_video_views_keyless(self, video_id: str) -> int:
        """Helper to parse a video's view count from its public HTML watch page."""
        try:
            url = f"https://www.youtube.com/watch?v={video_id}"
            headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}
            res = requests.get(url, headers=headers, timeout=10)
            if res.status_code == 200:
                match = re.search(r'"viewCount":"(\d+)"', res.text)
                if match:
                    return int(match.group(1))
                # Fallback parser if oEmbed viewCount is structured differently
                match_short = re.search(r'shortViewCountText":{"runs":\[{"text":"([^"]+)"', res.text)
                if match_short:
                    text = match_short.group(1).lower()
                    if "k" in text:
                        return int(float(text.replace("k", "").strip()) * 1000)
                    if "m" in text:
                        return int(float(text.replace("m", "").strip()) * 1000000)
        except Exception as e:
            print(f"Keyless view check failed for {video_id}: {e}")
        return 0  # Return 0 if scraping fails; spike detection ignores low-view videos



if __name__ == "__main__":
    tracker = YouTubeTracker()
    print("Testing keyless scraper on Graham Stephan...")
    channel_id = tracker.get_channel_id_by_handle("@grahamstephan")
    print(f"Channel ID: {channel_id}")
    videos = tracker.get_recent_videos(channel_id, 5)
    print(f"Recent videos fetched: {len(videos)}")
    for v in videos:
        print(f"- {v['title']} | Views: {v['views']}")

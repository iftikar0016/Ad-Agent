import os
import random
import io
import json
import re
from typing import List, Dict, Any
from dotenv import load_dotenv
from pinecone import Pinecone

load_dotenv()

_CLIENT_CACHE = {}

class PineconeClient:
    def __init__(self, index_name: str = None):
        self.index_name = index_name or os.getenv("PINECONE_INDEX_NAME", "fintech-ad-agent")
        self.api_key = os.getenv("PINECONE_API_KEY")
        cache_key = (self.index_name, self.api_key)
        cached = _CLIENT_CACHE.get(cache_key)
        if cached:
            self.pc = cached["pc"]
            self.assistant = cached["assistant"]
            return
        
        self.pc = None
        self.assistant = None
        
        if self.api_key:
            try:
                print("Connecting to Pinecone Assistant...")
                self.pc = Pinecone(api_key=self.api_key)
                self._init_assistant()
                if self.assistant:
                    _CLIENT_CACHE[cache_key] = {
                        "pc": self.pc,
                        "assistant": self.assistant,
                    }
            except Exception as e:
                print(f"Failed to initialize Pinecone Assistant Client: {e}")
        else:
            print("Pinecone API Key missing. Running in Mock Database Mode.")

    def _init_assistant(self):
        """Finds or creates the Pinecone Assistant."""
        if not self.pc:
            return
            
        try:
            # Retrieve existing assistant names
            raw_assistants = self.pc.assistant.list_assistants()
            existing = []
            for a in raw_assistants:
                if hasattr(a, 'name'):
                    existing.append(a.name)
                elif isinstance(a, dict) and 'name' in a:
                    existing.append(a['name'])
                else:
                    existing.append(str(a))
            
            if self.index_name not in existing:
                print(f"Creating Pinecone Assistant: {self.index_name}...")
                self.pc.assistant.create_assistant(
                    assistant_name=self.index_name,
                    instructions=(
                        "You are a Fintech advertising assistant. Ground your answers strictly in the "
                        "uploaded video transcripts and creator hooks. When requested for hooks, "
                        "always try to output in structured JSON format if possible."
                    ),
                    timeout=30
                )
                print("Pinecone Assistant created successfully.")
            else:
                print(f"Retrieving existing Pinecone Assistant: {self.index_name}...")
            
            # Correct proxy method to load an existing assistant
            self.assistant = self.pc.assistant(self.index_name)
            print("Pinecone Assistant initialized successfully.")
        except Exception as e:
            print(f"Error initializing Pinecone Assistant: {e}")

    def upsert_hook(self, video_id: str, title: str, channel_title: str, 
                    hook_text: str, category: str, emotional_trigger: str,
                    views: int, spike_factor: float) -> bool:
        """Uploads the hook/transcript block to the Pinecone Assistant as a text document stream."""
        if not self.api_key or not self.assistant:
            print(f"[Mock Assistant Upload] Uploaded Hook: '{hook_text[:40]}' | Category: {category}")
            return True
            
        try:
            # Structure the text block clearly for the assistant to parse
            doc_content = (
                f"Source Video ID: {video_id}\n"
                f"Creator Channel: {channel_title}\n"
                f"Video Title: {title}\n"
                f"Engagement Views: {views}\n"
                f"Engagement Spike Factor: {spike_factor}x\n"
                f"Hook Category: {category}\n"
                f"Psychological Driver: {emotional_trigger}\n\n"
                f"Transcript Hook:\n{hook_text}\n"
            )
            
            stream = io.BytesIO(doc_content.encode('utf-8'))
            file_name = f"hook_{video_id}.txt"
            
            print(f"Uploading file stream {file_name} to Pinecone Assistant...")
            self.assistant.upload_bytes_stream(
                stream=stream,
                file_name=file_name
            )
            print(f"Successfully uploaded {file_name} to Pinecone Assistant.")
            return True
        except Exception as e:
            print(f"Error uploading bytes stream to Pinecone Assistant: {e}")
            return False

    def query_similar_hooks(self, query_text: str, top_k: int = 5, category: str = None) -> List[Dict[str, Any]]:
        """Queries the Pinecone Assistant via chat and maps the output back to structured hooks metadata."""
        if not self.api_key or not self.assistant:
            print(f"[Mock Assistant Query] Query: '{query_text}' | Category: {category}")
            return self._generate_mock_query_results(category, top_k)
            
        try:
            category_filter = f" that fall under the '{category}' category" if category else ""
            prompt = (
                f"Search the uploaded video documents for hooks related to: '{query_text}'{category_filter}.\n"
                f"Provide a list of matching hooks. You MUST respond in a strict JSON format list of objects "
                f"with these keys: 'video_id', 'title', 'channel_title', 'hook_text', 'category', 'emotional_trigger', 'views', 'spike_factor'.\n"
                f"Example response:\n"
                f"```json\n"
                f"[\n"
                f"  {{\n"
                f"    \"video_id\": \"vid_1\",\n"
                f"    \"title\": \"3 secrets\",\n"
                f"    \"channel_title\": \"Graham Stephan\",\n"
                f"    \"hook_text\": \"Did you know...\",\n"
                f"    \"category\": \"Curiosity\",\n"
                f"    \"emotional_trigger\": \"Simplicity\",\n"
                f"    \"views\": 500000,\n"
                f"    \"spike_factor\": 3.5\n"
                f"  }}\n"
                f"]\n"
                f"```"
            )
            
            print("Chatting with Pinecone Assistant...")
            response = self.assistant.chat(
                messages=[
                    {"role": "user", "content": prompt}
                ]
            )
            
            content = response.message.content
            print(f"Pinecone Assistant response received ({len(content)} chars).")
            
            # Parse hooks out of the response
            hooks_data = self._parse_json_list(content)
            
            if hooks_data:
                formatted_hooks = []
                for i, item in enumerate(hooks_data):
                    formatted_hooks.append({
                        "score": 0.95 - (i * 0.05),
                        "id": f"assistant_hook_{i}",
                        "metadata": {
                            "video_id": item.get("video_id", f"assistant_vid_{i}"),
                            "title": item.get("title", "Creator Hook"),
                            "channel_title": item.get("channel_title", "Creator Channel"),
                            "hook_text": item.get("hook_text", "No text found"),
                            "category": item.get("category", category or "Curiosity"),
                            "emotional_trigger": item.get("emotional_trigger", "FOMO"),
                            "views": int(item.get("views", 100000)),
                            "spike_factor": float(item.get("spike_factor", 1.5))
                        }
                    })
                return formatted_hooks
                
            # If the assistant returned plain text instead of JSON list, wrap it nicely
            return [{
                "score": 0.90,
                "id": "assistant_plain_text",
                "metadata": {
                    "video_id": "assistant_doc",
                    "title": "Assistant Analysis",
                    "channel_title": "Pinecone Assistant",
                    "hook_text": content,
                    "category": category or "Curiosity",
                    "emotional_trigger": "Simplicity",
                    "views": 150000,
                    "spike_factor": 1.0
                }
            }]
            
        except Exception as e:
            print(f"Error chatting with Pinecone Assistant: {e}")
            return self._generate_mock_query_results(category, top_k)

    def _parse_json_list(self, text: str) -> List[Dict[str, Any]]:
        """Extracts JSON lists from Assistant responses."""
        match = re.search(r'```json\s*(\[.*?\]|\{.*?\})\s*```', text, re.DOTALL)
        if match:
            try:
                data = json.loads(match.group(1))
                return data if isinstance(data, list) else data.get("hooks", [data])
            except json.JSONDecodeError:
                pass
        try:
            data = json.loads(text)
            return data if isinstance(data, list) else data.get("hooks", [data])
        except json.JSONDecodeError:
            pass
        return []

    def _generate_mock_query_results(self, category: str, top_k: int) -> List[Dict[str, Any]]:
        """Generates realistic mock search results when index/assistant is unavailable."""
        mock_hooks = [
            {
                "id": "hook_mock_1",
                "score": 0.89,
                "metadata": {
                    "video_id": "mock_vid_0",
                    "title": "3 Secret credit card hacks the banks hate",
                    "channel_title": "Graham Stephan",
                    "hook_text": "Did you know you can call your bank and ask them to match your sign-up bonus? Yes, if they raised the offer within 90 days, they will match it.",
                    "category": "Curiosity",
                    "emotional_trigger": "Simplicity",
                    "views": 450000,
                    "spike_factor": 3.4
                }
            },
            {
                "id": "hook_mock_2",
                "score": 0.82,
                "metadata": {
                    "video_id": "mock_vid_1",
                    "title": "Inflation is eating your cash savings",
                    "channel_title": "Humphrey Yang",
                    "hook_text": "If you keep your money in a traditional bank savings account, you are earning literally 0.01% interest. That means if you have $10,000, you earn $1 a year.",
                    "category": "Fear",
                    "emotional_trigger": "Financial Anxiety",
                    "views": 850000,
                    "spike_factor": 4.1
                }
            },
            {
                "id": "hook_mock_3",
                "score": 0.78,
                "metadata": {
                    "video_id": "mock_vid_2",
                    "title": "I tracked my spending with automated apps for 30 days",
                    "channel_title": "Ali Abdaal",
                    "hook_text": "I realized I was spending over $300 a month on unused subscriptions. Once I canceled them and automated my savings, my net worth jumped immediately.",
                    "category": "Gain",
                    "emotional_trigger": "Wealth Building",
                    "views": 320000,
                    "spike_factor": 2.8
                }
            }
        ]
        
        if category:
            mock_hooks = [h for h in mock_hooks if h["metadata"]["category"].lower() == category.lower()]
            
        return mock_hooks[:top_k]

import os
import json
import re
from typing import Dict, Any, List
from openai import OpenAI
from langgraph.graph import StateGraph, END
from dotenv import load_dotenv

from agent.state import AgentState
from agent import prompts
from database.pinecone_client import PineconeClient

load_dotenv()

class FintechAdAgent:
    def __init__(self, db: PineconeClient = None):
        # Configure Moonshot AI (Kimi k-2.6) - configurable for Nvidia catalog compatibility
        self.api_key = os.getenv("MOONSHOT_API_KEY")
        self.base_url = os.getenv("MOONSHOT_BASE_URL", "https://api.moonshot.cn/v1")
        self.model_name = os.getenv("MOONSHOT_MODEL", "moonshot-v1-32k")
        self.client = None
        if self.api_key:
            self.client = OpenAI(
                api_key=self.api_key,
                base_url=self.base_url
            )
        else:
            print("Moonshot API Key missing. Running in Mock LLM Mode.")
            
        # Reuse the API-level Pinecone client when one is provided.
        self.db = db or PineconeClient()
        
        # Build graph
        self.workflow = self._build_graph()

    def _call_llm(self, prompt: str, system_message: str = "You are a helpful assistant.") -> str:
        """Helper to invoke the Kimi k-2.6 model (or fall back to mock)."""
        if self.client:
            try:
                response = self.client.chat.completions.create(
                    model=self.model_name,
                    messages=[
                        {"role": "system", "content": system_message},
                        {"role": "user", "content": prompt}
                    ],
                    temperature=0.3
                )
                return response.choices[0].message.content
            except Exception as e:
                print(f"Error calling Moonshot API: {e}")
                return self._generate_mock_llm_response(prompt)
        else:
            return self._generate_mock_llm_response(prompt)

    def _parse_json_from_text(self, text: str) -> Dict[str, Any]:
        """Robustly extracts and parses JSON from markdown wrappers or text blocks."""
        # Try finding json block ```json ... ```
        match = re.search(r'```json\s*(\{.*?\})\s*```', text, re.DOTALL)
        if match:
            try:
                return json.loads(match.group(1))
            except json.JSONDecodeError:
                pass
                
        # Try finding raw curly braces { ... }
        match_raw = re.search(r'(\{.*\})', text, re.DOTALL)
        if match_raw:
            try:
                return json.loads(match_raw.group(1))
            except json.JSONDecodeError:
                pass
                
        # Fallback to direct json load
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            print(f"Failed to parse JSON from response: {text[:200]}...")
            return {}

    def extract_patterns_node(self, state: AgentState) -> Dict[str, Any]:
        """Node: Extracts hooks and structural pacing from the transcript."""
        print("--- Node: Extracting Creator Patterns ---")
        transcript = state.get("raw_transcript", "")
        if not transcript:
            return {"errors": ["No transcript available to analyze."]}

        prompt = prompts.PATTERN_EXTRACTOR_PROMPT.replace("{transcript}", transcript)
        response_text = self._call_llm(prompt, "You are a social media trend analyst. You must output your response in a single, valid JSON block inside a ```json ... ``` code block. Do not include any other text, conversational filler, markdown formatting, or HTML tags outside the json block.")
        data = self._parse_json_from_text(response_text)
        
        return {
            "extracted_hooks": data.get("hooks", []),
            "video_structure": data.get("video_structure", {})
        }

    def index_patterns_node(self, state: AgentState) -> Dict[str, Any]:
        """Node: Indexes the extracted hooks in the Pinecone Vector DB."""
        print("--- Node: Indexing Hooks in Pinecone ---")
        hooks = state.get("extracted_hooks", [])
        metadata = state.get("video_metadata", {})
        video_id = metadata.get("video_id", "unknown_video")
        title = metadata.get("title", "Unknown Title")
        channel = metadata.get("channel_title", "Unknown Channel")
        views = metadata.get("views", 0)
        spike_factor = metadata.get("spike_factor", 1.0)
        
        indexed_count = 0
        for hook in hooks:
            hook_text = hook.get("text", "")
            category = hook.get("category", "Curiosity")
            trigger = hook.get("emotional_trigger", "FOMO")
            
            success = self.db.upsert_hook(
                video_id=video_id,
                title=title,
                channel_title=channel,
                hook_text=hook_text,
                category=category,
                emotional_trigger=trigger,
                views=views,
                spike_factor=spike_factor
            )
            if success:
                indexed_count += 1
                
        print(f"Successfully indexed {indexed_count} hooks in vector database.")
        return {}

    def synthesize_ad_node(self, state: AgentState) -> Dict[str, Any]:
        """Node: Retrieves viral hooks and translates them to fintech ad scripts."""
        print("--- Node: Synthesizing Fintech Ad Scripts ---")
        brief = state.get("product_brief", {})
        hooks = state.get("extracted_hooks", [])
        structure = state.get("video_structure", {})
        
        # If we have a compliance feedback loop, append it to the synthesis briefing
        compliance_feedback = ""
        report = state.get("compliance_report", {})
        if report and not report.get("passed", True):
            compliance_feedback = (
                f"\n\n### CRITICAL COMPLIANCE FEEDBACK (REWRITE REQUIRED):\n"
                f"Flags: {report.get('flags', [])}\n"
                f"Recommendations: {report.get('recommendations', '')}"
            )
            
        # Standard query terms from the product brief features
        query_text = f"finance tips, {brief.get('description', '')}"
        
        # Retrieve similar hooks from Pinecone for inspiration
        similar_hooks = self.db.query_similar_hooks(query_text, top_k=2)
        inspiration_text = ""
        for i, match in enumerate(similar_hooks):
            m_data = match["metadata"]
            inspiration_text += f"\nInspiration {i+1}: Category: {m_data['category']} | Trigger: {m_data['emotional_trigger']} | Text: {m_data['hook_text']}"

        prompt = prompts.AD_SYNTHESIS_PROMPT
        prompt = prompt.replace("{source_hooks}", json.dumps(hooks, indent=2))
        prompt = prompt.replace("{source_structure}", json.dumps(structure, indent=2))
        prompt = prompt.replace("{product_name}", brief.get("product_name", "FintechApp"))
        prompt = prompt.replace("{description}", brief.get("description", "Fintech Platform"))
        prompt = prompt.replace("{features}", ", ".join(brief.get("features", [])))
        prompt = prompt.replace("{target_audience}", brief.get("target_audience", "Young Adults"))
        prompt = prompt.replace("{brand_voice}", brief.get("brand_voice", "Educational & Conversational"))
        
        if inspiration_text:
            prompt += f"\n\n### ADDITIONAL INSPIRATION FROM VIRAL HOOKS:\n{inspiration_text}"
        
        if compliance_feedback:
            prompt += compliance_feedback

        response_text = self._call_llm(prompt, "You are a direct response fintech copywriter. You must output your response in a single, valid JSON block inside a ```json ... ``` code block. Do not include any other text, conversational filler, markdown formatting, or HTML tags outside the json block.")
        data = self._parse_json_from_text(response_text)
        
        return {
            "ad_scripts": data.get("ad_scripts", []),
            "iteration_count": state.get("iteration_count", 0) + 1
        }

    def compliance_check_node(self, state: AgentState) -> Dict[str, Any]:
        """Node: Audits generated scripts against fintech regulations."""
        print("--- Node: Inspecting Compliance Guardrails ---")
        scripts = state.get("ad_scripts", [])
        
        prompt = prompts.COMPLIANCE_CHECKER_PROMPT.replace("{ad_scripts}", json.dumps(scripts, indent=2))
        response_text = self._call_llm(prompt, "You are a regulatory compliance officer. You must output your response in a single, valid JSON block inside a ```json ... ``` code block. Do not include any other text, conversational filler, markdown formatting, or HTML tags outside the json block.")
        data = self._parse_json_from_text(response_text)
        
        return {
            "compliance_report": {
                "passed": data.get("passed", True),
                "flags": data.get("flags", []),
                "recommendations": data.get("recommendations", "")
            }
        }

    def should_continue(self, state: AgentState) -> str:
        """Router: Evaluates compliance results to decide next node."""
        report = state.get("compliance_report", {})
        iteration = state.get("iteration_count", 0)
        
        if report.get("passed", True):
            print("--- Route: Compliance PASSED. Proceeding to Output ---")
            return "approved"
        elif iteration >= 3:
            print("--- Route: Compliance FAILED but Max Iterations Reached. Flagging ---")
            return "flagged"
        else:
            print(f"--- Route: Compliance FAILED (Iteration {iteration}/3). Rewriting... ---")
            return "rewrite"

    def _build_graph(self) -> StateGraph:
        """Constructs and compiles the StateGraph workflow."""
        builder = StateGraph(AgentState)
        
        # Add Nodes
        builder.add_node("extract_patterns", self.extract_patterns_node)
        builder.add_node("index_patterns", self.index_patterns_node)
        builder.add_node("synthesize_ad", self.synthesize_ad_node)
        builder.add_node("compliance_check", self.compliance_check_node)
        
        # Set Entry Point
        builder.set_entry_point("extract_patterns")
        
        # Define Flow
        builder.add_edge("extract_patterns", "index_patterns")
        builder.add_edge("index_patterns", "synthesize_ad")
        builder.add_edge("synthesize_ad", "compliance_check")
        
        # Add Conditional Router
        builder.add_conditional_edges(
            "compliance_check",
            self.should_continue,
            {
                "approved": END,
                "flagged": END,
                "rewrite": "synthesize_ad"
            }
        )
        
        return builder.compile()

    def run(self, raw_transcript: str, video_metadata: Dict[str, Any], product_brief: Dict[str, Any]) -> Dict[str, Any]:
        """Runs the compiled LangGraph workflow end-to-end."""
        initial_state = {
            "video_metadata": video_metadata,
            "raw_transcript": raw_transcript,
            "product_brief": product_brief,
            "extracted_hooks": [],
            "video_structure": {},
            "ad_scripts": [],
            "compliance_report": {"passed": True, "flags": [], "recommendations": ""},
            "iteration_count": 0,
            "errors": []
        }
        return self.workflow.invoke(initial_state)

    def _generate_mock_llm_response(self, prompt: str) -> str:
        """Generates realistic mock LLM JSON strings for testing and fallback."""
        if "analyze" in prompt.lower() or "transcript" in prompt.lower():
            return """```json
{
  "hooks": [
    {
      "text": "Did you know you can call your bank and ask them to match your sign-up bonus? Yes, if they raised the offer within 90 days, they will match it.",
      "category": "Curiosity",
      "emotional_trigger": "Simplicity",
      "explanation": "Stops the scroll by presenting a loophole of direct value that feels like a 'secret hack'."
    }
  ],
  "video_structure": {
    "outline": [
      "Open with bank hack hook",
      "Contrast with traditional high-yield bank rates",
      "Introduce alternative high-yield saving app",
      "Show screen capture of interest compounding",
      "Call to action to sign up using bio link"
    ],
    "pacing": "Fast-paced, high editing retention, zoom-ins every 3 seconds.",
    "emotional_drivers": ["FOMO", "Simplicity", "Relief"]
  }
}
```"""
        elif "compliance auditor" in prompt.lower() or "regulations & guardrails" in prompt.lower():
            # If the script contains illegal phrases like "guaranteed wealth", simulate a check failure
            # Otherwise, simulate compliance passing
            if "10% risk-free" in prompt.lower() or "guarantee a 10%" in prompt.lower():
                return """```json
{
  "passed": false,
  "flags": [
    "Line 'Our budgeting app guarantees a 5% wealth compound return.' violates regulation SEC/FINRA prohibiting guarantee of variable returns."
  ],
  "recommendations": "Change the wording from 'guarantees a 5% wealth compound return' to 'helps automate saving into options earning up to 5% variable APY, subject to change'."
}
```"""
            else:
                return """```json
{
  "passed": true,
  "flags": [],
  "recommendations": "Scripts satisfy standard compliance guardrails. Ensure visual disclaimers are added for interest rates."
}
```"""
        else:
            # Script synthesis mock
            # If it's a retry due to compliance (check for recommendations in prompt)
            if "compliance feedback" in prompt.lower():
                return """```json
{
  "ad_scripts": [
    {
      "platform": "TikTok",
      "hook_style": "Green Screen Reaction",
      "voiceover": "Hey, Graham Stephan shared a hack to ask your bank to match credit card sign-up bonuses. But what if you could automate savings on that card? That is why we built SaveEasy. It automatically rounds up every transaction and deposits it into a savings account that can earn up to a 5% variable APY. Rates are variable and subject to change.",
      "visual_cues": "Host pointing to Graham's spiked YouTube thumbnail on green screen background. App mockup slides in showing transaction rounding up from $3.50 to $4.00.",
      "cta": "Link in bio to download SaveEasy today."
    }
  ]
}
```"""
            else:
                # First run - output script that intentionally violates compliance to demonstrate the retry loop
                return """```json
{
  "ad_scripts": [
    {
      "platform": "TikTok",
      "hook_style": "Green Screen Reaction",
      "voiceover": "Hey, Graham Stephan shared a hack to ask your bank to match credit card sign-up bonuses. But what if you could automate savings on that card? That is why we built SaveEasy. We guarantee a 10% risk-free return on your money starting on day one.",
      "visual_cues": "Host pointing to Graham's spiked YouTube thumbnail on green screen. App mockup slides in showing guaranteed growth.",
      "cta": "Link in bio to download SaveEasy today."
    }
  ]
}
```"""

if __name__ == "__main__":
    agent = FintechAdAgent()
    print("Testing LangGraph agent...")
    brief = {
        "product_name": "SaveEasy",
        "description": "An automated budgeting and savings app.",
        "features": ["Automatic round-ups", "5% High-Yield APY", "Zero fees"],
        "target_audience": "Gen Z and Millennials who struggle to save",
        "brand_voice": "Friendly, creator-like, direct"
    }
    metadata = {
        "video_id": "mock_vid_0",
        "title": "3 Credit Card Hacks",
        "channel_title": "Graham Stephan",
        "views": 450000,
        "spike_factor": 3.4
    }
    transcript = "Hey guys, today I am sharing 3 secret credit card hacks that banks hate..."
    
    result = agent.run(transcript, metadata, brief)
    print("\n--- Final Script Result ---")
    print(json.dumps(result.get("ad_scripts", []), indent=2))
    print("\n--- Compliance Report ---")
    print(json.dumps(result.get("compliance_report", {}), indent=2))
    print(f"Iterations run: {result.get('iteration_count', 0)}")

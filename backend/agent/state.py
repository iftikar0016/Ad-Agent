from typing import TypedDict, List, Dict, Any, Optional

class AgentState(TypedDict):
    """Represents the state of our ad concept agent graph."""
    # Input data
    video_metadata: Dict[str, Any]
    raw_transcript: str
    product_brief: Dict[str, Any]  # {product_name, description, features, target_audience, brand_voice, platforms}
    
    # Processed analysis
    extracted_hooks: List[Dict[str, Any]]  # List of hook variants found: {text, category, emotional_trigger, explanation}
    video_structure: Dict[str, Any]       # {pacing, outline: List[str], emotional_drivers: List[str]}
    
    # Generated concepts
    ad_scripts: List[Dict[str, Any]]       # List of generated ad copy: {platform, hook, script_body, visual_cues, cta}
    
    # Compliance check details
    compliance_report: Dict[str, Any]      # {passed: bool, flags: List[str], recommendations: str}
    iteration_count: int
    errors: List[str]

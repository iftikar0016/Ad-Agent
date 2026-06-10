import re
from youtube_transcript_api import YouTubeTranscriptApi, TranscriptsDisabled, NoTranscriptFound

class TranscriptFetcher:
    def __init__(self):
        pass

    def get_transcript(self, video_id: str) -> str:
        """Fetches the full text transcript of a YouTube video."""
        if video_id.startswith("mock_"):
            return self._generate_mock_transcript(video_id)

        try:
            transcript_list = YouTubeTranscriptApi().fetch(video_id)
            # Combine the chunks into a continuous string
            full_text = " ".join([chunk.text for chunk in transcript_list])
            # Clean up double spaces, newlines, etc.
            full_text = re.sub(r'\s+', ' ', full_text).strip()
            return full_text
        except (TranscriptsDisabled, NoTranscriptFound) as e:
            print(f"Transcript not available for video {video_id}: {e}")
            return ""
        except Exception as e:
            print(f"Error fetching transcript for video {video_id}: {e}")
            return ""

    def get_transcript_segments(self, video_id: str, duration_sec: float = 30) -> str:
        """Fetches only the initial segment of the transcript (e.g., first 30 seconds) for hook analysis."""
        if video_id.startswith("mock_"):
            return "Hey guys! Today I am going to show you 3 secret credit card hacks that the banks absolutely do not want you to know. Seriously, if you use these tips, you'll earn thousands of dollars in rewards this year alone. Let's dive right in."

        try:
            transcript_list = YouTubeTranscriptApi().fetch(video_id)
            hook_text_list = []
            for chunk in transcript_list:
                if chunk.start <= duration_sec:
                    hook_text_list.append(chunk.text)
                else:
                    break
            return " ".join(hook_text_list)
        except Exception as e:
            print(f"Error fetching hook segment for video {video_id}: {e}")
            return ""

    def _generate_mock_transcript(self, video_id: str) -> str:
        """Generates realistic mock finance creator transcripts for local testing."""
        # Custom mock transcripts depending on mock video id
        if "0" in video_id:
            return (
                "Hey guys, today I am sharing 3 secret credit card hacks that banks hate. "
                "First, did you know you can call your bank and ask them to match your sign-up bonus? "
                "Yes, if they raised the offer within 90 days, they will often credit you the difference. "
                "Second, use a card that gives you 5% cashback on utilities, but pay it using an automated service. "
                "Third, never close your oldest credit card even if you don't use it, because it affects your credit age history. "
                "This is how you beat the credit score system! Subscribe for more finance hacks."
            )
        elif "1" in video_id:
            return (
                "Inflation is breaking the economy and your bank account is losing value every single day. "
                "If you keep your money in a traditional bank savings account, you are earning literally 0.01% interest. "
                "That means if you have ten thousand dollars, you earn one dollar a year. It's a joke! "
                "Instead, you need to open a High-Yield Savings Account. Right now, online banks are offering 4.5% or 5% APY. "
                "That is 500 dollars a year for doing nothing. It is fully insured by the FDIC, so there is zero risk. "
                "Don't let inflation eat your hard-earned savings. Move your cash today."
            )
        else:
            return (
                "I spent 30 days tracking every single purchase I made using automated budgeting apps. "
                "Here is what happened. I realized I was spending over 300 dollars a month on unused subscriptions. "
                "Gym memberships, streaming channels, apps I forgot about. Once I canceled them and automated my savings, "
                "my net worth jumped immediately. You don't need a massive salary to build wealth, you just need system controls. "
                "I automated my savings so that 20% of every paycheck goes straight into index funds before I even see it. "
                "Try it for one month and see how fast your portfolio grows."
            )

if __name__ == "__main__":
    fetcher = TranscriptFetcher()
    print("Testing TranscriptFetcher with mock ID...")
    print(fetcher.get_transcript("mock_vid_1"))

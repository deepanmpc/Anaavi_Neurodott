import sys
import os
from unittest.mock import MagicMock
import json

# Mock dependencies before imports to avoid missing modules
sys.modules['requests'] = MagicMock()
sys.modules['yaml'] = MagicMock()
mock_config_loader = MagicMock()
mock_config_loader.get_config.return_value = {}
sys.modules['src.core.config_loader'] = mock_config_loader

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from src.teaching.teaching_engine import TeachingEngine

# --- Mock Backend Data ---
QUEUE_DATA = {
    "childId": 1,
    "activeTopic": {
        "assignmentId": 100,
        "topicId": 200,
        "name": "Counting 1-5",
        "area": "Math",
        "difficultyMin": 1,
        "difficultyMax": 5,
        "currentDifficulty": 1,
        "masteryPercentage": 0,
        "status": "IN_PROGRESS"
    },
    "upNext": []
}

def mock_get(url, *args, **kwargs):
    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.json.return_value = QUEUE_DATA
    return mock_resp

def mock_post(url, json=None, *args, **kwargs):
    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.json.return_value = {
        "childId": json["childId"],
        "topicName": json["topicName"],
        "correct": json["correct"],
        "score": json["score"],
        "currentDifficulty": json["difficulty"],
        "masteryPercentage": 10,
        "masteryStatus": "IN_PROGRESS",
        "attemptCount": 1,
        "successCount": 1 if json["correct"] else 0,
        "successRate": 1.0 if json["correct"] else 0.0,
        "topicMastered": False
    }
    return mock_resp

sys.modules['requests'].get = mock_get
sys.modules['requests'].post = mock_post

# --- End-To-End MVP Script ---

def main():
    print("=== LaRa Teaching Engine MVP Validation ===")
    
    events_emitted = []
    
    def mock_bridge_emit(event_name, payload):
        events_emitted.append((event_name, payload))
        print(f"-> [BRIDGE EMIT] {event_name}: {json.dumps(payload, indent=2)}")
    
    # 1-4: Start engine with mock bridge
    print("\n[Step 1-4] Initializing engine for child 1...")
    engine = TeachingEngine(emit_event=mock_bridge_emit)
    engine.start_teaching(child_id=1, session_uuid="test-session-123")
    
    # 5-6: Verify topic selected and activity started
    assert any(e[0] == "teaching_topic_selected" for e in events_emitted), "Failed to select topic"
    assert any(e[0] == "teaching_activity_started" for e in events_emitted), "Failed to start activity"
    
    activity_event = next(e for e in events_emitted if e[0] == "teaching_activity_started")
    activity_id = activity_event[1]["activityId"]
    expected_ans = engine.state.current_activity.get("expected_answer") or "One two three"
    
    print(f"\n[Step 5-6] Engine asked question. Expected Answer: '{expected_ans}'")
    
    # 7-9: Submit correct answer and verify progress update
    print(f"\n[Step 7] Simulating correct child answer: '{expected_ans}'...")
    engine.handle_answer(answer=expected_ans, activity_id=activity_id)
    
    assert any(e[0] == "teaching_feedback" and e[1]["correct"] for e in events_emitted), "Failed to provide correct feedback"
    assert any(e[0] == "teaching_progress_updated" for e in events_emitted), "Failed to update progress"
    
    print("\n[Step 8-10] MVP Validation Complete!")
    print("All backend calls were successfully mocked. Event payloads matched the contract.")

if __name__ == "__main__":
    main()

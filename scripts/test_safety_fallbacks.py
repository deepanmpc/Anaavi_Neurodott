import sys
import os
from unittest.mock import MagicMock
import json

sys.modules['requests'] = MagicMock()
sys.modules['yaml'] = MagicMock()
mock_config_loader = MagicMock()
mock_config_loader.get_config.return_value = {}
sys.modules['src.core.config_loader'] = mock_config_loader

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from src.teaching.teaching_engine import TeachingEngine

def test_safety():
    events = []
    def mock_emit(event, payload):
        events.append((event, payload))
    
    engine = TeachingEngine(emit_event=mock_emit)
    
    # Mock no curriculum
    engine.curriculum_client.get_queue = MagicMock(return_value={"activeTopic": None})
    
    engine.start_teaching(child_id=1, session_uuid="test")
    assert not engine.is_active(), "Engine should not be active without curriculum"
    assert events[-1][0] == "teaching_no_curriculum"
    
    # Mock normal curriculum
    engine.curriculum_client.get_queue = MagicMock(return_value={
        "activeTopic": {
            "assignmentId": 1, "topicId": 1, "name": "Counting", "difficultyMin": 1, "difficultyMax": 3, "currentDifficulty": 2, "masteryPercentage": 0
        }
    })
    
    engine.start_teaching(child_id=1, session_uuid="test2")
    assert engine.is_active()
    
    # Test Empty answer
    events.clear()
    activity_id = engine.state.current_activity['activity_id']
    engine.handle_answer("", activity_id)
    assert events[-1][0] == "teaching_feedback"
    assert "didn't quite catch that" in events[-1][1]["message"]
    assert engine.state.attempt_number == 1
    
    # Test second empty answer
    events.clear()
    engine.handle_answer("", activity_id)
    assert events[-1][0] == "teaching_feedback"
    assert "Let me help" in events[-1][1]["message"]
    
    # Test unclear answer
    events.clear()
    engine.state.attempt_number = 0
    engine.handle_answer("[unclear]", activity_id)
    assert events[-1][0] == "teaching_feedback"
    assert "I'm not sure I understood" in events[-1][1]["message"]
    
    # Test frustration
    events.clear()
    engine.state.mood = "frustrated"
    engine.handle_answer("wrong", activity_id)
    assert not engine.is_active()
    feedback_event = [e for e in events if e[0] == "teaching_feedback"][-1]
    assert feedback_event[1]["nextAction"] == "PAUSE"
    
    # Test stop session
    events.clear()
    engine.stop_teaching()
    assert events[-1][0] == "teaching_session_ended"
    
    print("Safety fallback tests passed!")

if __name__ == "__main__":
    test_safety()

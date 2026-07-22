import sys
import os
from unittest.mock import MagicMock

# Mock dependencies before any imports
sys.modules['requests'] = MagicMock()
sys.modules['yaml'] = MagicMock()

mock_config_loader = MagicMock()
mock_config_loader.get_config.return_value = {}
sys.modules['src.core.config_loader'] = mock_config_loader

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from src.teaching.teaching_engine import TeachingEngine

class MockCurriculumClient:
    def __init__(self):
        self.queue = {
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
        self.post_called = False

    def get_queue(self, child_id):
        return self.queue

    def post_attempt(self, attempt_data):
        self.post_called = True
        return {
            "childId": attempt_data["childId"],
            "topicName": attempt_data["topicName"],
            "correct": attempt_data["correct"],
            "score": attempt_data["score"],
            "currentDifficulty": attempt_data["difficulty"],
            "masteryPercentage": 20,
            "masteryStatus": "IN_PROGRESS",
            "attemptCount": 1,
            "successCount": 1 if attempt_data["correct"] else 0,
            "successRate": 1.0 if attempt_data["correct"] else 0.0,
            "topicMastered": False
        }
    
    def assign_default_topics(self, child_id):
        pass


def test_engine_flow_correct_answer():
    events = []
    def on_event(name, payload):
        events.append((name, payload))

    engine = TeachingEngine(emit_event=on_event)
    engine.curriculum_client = MockCurriculumClient()
    
    # Start engine (emits topic selected and first activity)
    engine.start_teaching(child_id=1, session_uuid="test-uuid")
    
    assert any(e[0] == "teaching_topic_selected" for e in events), "Missing teaching_topic_selected event"
    assert any(e[0] == "teaching_activity_started" for e in events), "Missing teaching_activity_started event"
    
    # Find the started activity ID and expected answer
    activity_event = next(e for e in events if e[0] == "teaching_activity_started")
    activity_id = activity_event[1]["activityId"]
    expected_ans = engine.state.current_activity["expected_answer"]
    
    # Submit correct answer
    engine.handle_answer(answer=expected_ans, activity_id=activity_id)
    
    assert any(e[0] == "teaching_feedback" and e[1]["correct"] for e in events), "Missing or incorrect teaching_feedback event"
    assert any(e[0] == "teaching_progress_updated" for e in events), "Missing teaching_progress_updated event"
    assert engine.curriculum_client.post_called is True, "Backend client post_attempt was not called"


if __name__ == "__main__":
    tests = [test_engine_flow_correct_answer]
    passed, failed = 0, 0
    for test in tests:
        try:
            test()
            print(f"  PASS  {test.__name__}")
            passed += 1
        except AssertionError as e:
            print(f"  FAIL  {test.__name__}: {e}")
            failed += 1
        except Exception as e:
            import traceback
            traceback.print_exc()
            print(f"  ERROR {test.__name__}: {e}")
            failed += 1
    print(f"\n{passed} passed, {failed} failed")
    
    if failed > 0:
        sys.exit(1)

"""
Tests for the LaRa Teaching Engine Mastery Policy.
All difficulty decisions must be deterministic.
"""

import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from src.teaching.mastery_policy import MasteryPolicy
from src.teaching.teaching_state import TeachingState


def test_increase_when_conditions_met():
    state = TeachingState()
    state.consecutive_correct = 3
    state.mood = 'neutral'
    state.engagement_score = 0.6
    state.hint_used_this_activity = False
    state.current_difficulty = 1
    state.current_topic = {'difficultyMin': 1, 'difficultyMax': 5}
    
    result = MasteryPolicy.decide_difficulty_change(state)
    assert result == 'INCREASE'


def test_hold_when_mixed_success():
    state = TeachingState()
    state.consecutive_correct = 1
    state.consecutive_incorrect = 1
    state.mood = 'neutral'
    state.engagement_score = 0.5
    state.current_topic = {'difficultyMin': 1, 'difficultyMax': 5}
    
    result = MasteryPolicy.decide_difficulty_change(state)
    assert result == 'HOLD'


def test_decrease_when_frustrated():
    state = TeachingState()
    state.consecutive_incorrect = 2
    state.mood = 'frustrated'
    state.engagement_score = 0.2
    state.current_difficulty = 3
    state.current_topic = {'difficultyMin': 1, 'difficultyMax': 5}
    
    result = MasteryPolicy.decide_difficulty_change(state)
    assert result == 'DECREASE'


def test_no_increase_at_max():
    state = TeachingState()
    state.consecutive_correct = 5
    state.mood = 'happy'
    state.engagement_score = 0.9
    state.hint_used_this_activity = False
    state.current_difficulty = 5
    state.current_topic = {'difficultyMin': 1, 'difficultyMax': 5}
    
    result = MasteryPolicy.decide_difficulty_change(state)
    assert result == 'HOLD'  # Can't go above max


def test_no_decrease_at_min():
    state = TeachingState()
    state.consecutive_incorrect = 3
    state.mood = 'sad'
    state.engagement_score = 0.1
    state.current_difficulty = 1
    state.current_topic = {'difficultyMin': 1, 'difficultyMax': 5}
    
    result = MasteryPolicy.decide_difficulty_change(state)
    assert result == 'HOLD'  # Can't go below min


def test_hold_when_hint_used():
    state = TeachingState()
    state.consecutive_correct = 3
    state.mood = 'neutral'
    state.engagement_score = 0.6
    state.hint_used_this_activity = True  # Hint dependency
    state.current_difficulty = 2
    state.current_topic = {'difficultyMin': 1, 'difficultyMax': 5}
    
    result = MasteryPolicy.decide_difficulty_change(state)
    assert result == 'HOLD'


def test_apply_increase():
    state = TeachingState()
    state.current_difficulty = 2
    state.current_topic = {'difficultyMin': 1, 'difficultyMax': 5}
    state.consecutive_correct = 3
    state.consecutive_incorrect = 0
    
    new_diff = MasteryPolicy.apply_difficulty_change(state, 'INCREASE')
    assert new_diff == 3
    assert state.consecutive_correct == 0  # Reset after change


def test_apply_decrease():
    state = TeachingState()
    state.current_difficulty = 3
    state.current_topic = {'difficultyMin': 1, 'difficultyMax': 5}
    state.consecutive_correct = 0
    state.consecutive_incorrect = 2
    
    new_diff = MasteryPolicy.apply_difficulty_change(state, 'DECREASE')
    assert new_diff == 2
    assert state.consecutive_incorrect == 0  # Reset after change


def test_apply_hold():
    state = TeachingState()
    state.current_difficulty = 3
    state.current_topic = {'difficultyMin': 1, 'difficultyMax': 5}
    
    new_diff = MasteryPolicy.apply_difficulty_change(state, 'HOLD')
    assert new_diff == 3


def test_clamp_max():
    state = TeachingState()
    state.current_difficulty = 5
    state.current_topic = {'difficultyMin': 1, 'difficultyMax': 5}
    
    new_diff = MasteryPolicy.apply_difficulty_change(state, 'INCREASE')
    assert new_diff == 5  # Clamped


def test_clamp_min():
    state = TeachingState()
    state.current_difficulty = 1
    state.current_topic = {'difficultyMin': 1, 'difficultyMax': 5}
    
    new_diff = MasteryPolicy.apply_difficulty_change(state, 'DECREASE')
    assert new_diff == 1  # Clamped


if __name__ == '__main__':
    tests = [
        test_increase_when_conditions_met, test_hold_when_mixed_success,
        test_decrease_when_frustrated, test_no_increase_at_max,
        test_no_decrease_at_min, test_hold_when_hint_used,
        test_apply_increase, test_apply_decrease, test_apply_hold,
        test_clamp_max, test_clamp_min
    ]
    passed = 0
    failed = 0
    for test in tests:
        try:
            test()
            print(f"  PASS  {test.__name__}")
            passed += 1
        except AssertionError as e:
            print(f"  FAIL  {test.__name__}: {e}")
            failed += 1
        except Exception as e:
            print(f"  ERROR {test.__name__}: {e}")
            failed += 1
    print(f"\n{passed} passed, {failed} failed")

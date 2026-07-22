from .teaching_state import TeachingState

class MasteryPolicy:
    @staticmethod
    def decide_difficulty_change(teaching_state: TeachingState) -> str:
        current_difficulty = teaching_state.current_difficulty
        topic = teaching_state.current_topic
        
        diff_min = topic.get('difficultyMin', 1) if topic else 1
        diff_max = topic.get('difficultyMax', 3) if topic else 3

        # DECREASE when ANY of these conditions are met:
        decrease_triggers = (
            teaching_state.consecutive_incorrect >= 2 or
            teaching_state.mood in ('frustrated', 'sad') or
            teaching_state.engagement_score < 0.30
        )

        if decrease_triggers and current_difficulty > diff_min:
            return 'DECREASE'

        # INCREASE when ALL of these conditions are met:
        increase_conditions = (
            teaching_state.consecutive_correct >= 3 and
            teaching_state.mood in ('neutral', 'happy') and
            teaching_state.engagement_score >= 0.45 and
            not teaching_state.hint_used_this_activity and
            current_difficulty < diff_max
        )

        if increase_conditions:
            return 'INCREASE'

        return 'HOLD'

    @staticmethod
    def apply_difficulty_change(teaching_state: TeachingState, direction: str) -> int:
        topic = teaching_state.current_topic
        diff_min = topic.get('difficultyMin', 1) if topic else 1
        diff_max = topic.get('difficultyMax', 3) if topic else 3

        if direction == 'INCREASE':
            teaching_state.current_difficulty = min(teaching_state.current_difficulty + 1, diff_max)
            teaching_state.consecutive_correct = 0
            teaching_state.consecutive_incorrect = 0
        elif direction == 'DECREASE':
            teaching_state.current_difficulty = max(teaching_state.current_difficulty - 1, diff_min)
            teaching_state.consecutive_correct = 0
            teaching_state.consecutive_incorrect = 0

        return teaching_state.current_difficulty

from dataclasses import dataclass, field
from typing import Optional, List, Dict, Any
import uuid
import logging

logger = logging.getLogger(__name__)

@dataclass
class TeachingState:
    session_uuid: str = field(default_factory=lambda: str(uuid.uuid4()))
    child_id: Optional[int] = None
    state: str = 'IDLE'
    current_topic: Optional[dict] = None
    current_activity: Optional[dict] = None
    activity_counter: int = 0
    current_difficulty: int = 1
    mastery_percentage: int = 0
    consecutive_correct: int = 0
    consecutive_incorrect: int = 0
    hint_used_this_activity: bool = False
    attempt_number: int = 0
    mood: str = 'neutral'
    engagement_score: float = 0.5
    pending_attempts: list = field(default_factory=list)
    up_next_topics: list = field(default_factory=list)
    custom_curriculum_topics: list = field(default_factory=list)

    def reset(self):
        self.state = 'IDLE'
        self.current_topic = None
        self.current_activity = None
        self.activity_counter = 0
        self.current_difficulty = 1
        self.mastery_percentage = 0
        self.consecutive_correct = 0
        self.consecutive_incorrect = 0
        self.hint_used_this_activity = False
        self.attempt_number = 0
        self.mood = 'neutral'
        self.engagement_score = 0.5
        self.pending_attempts = []
        self.up_next_topics = []
        self.custom_curriculum_topics = []

    def transition_to(self, new_state: str) -> None:
        logger.info(f"Transitioning from {self.state} to {new_state}")
        self.state = new_state

    def generate_activity_id(self) -> str:
        topic_name = self.current_topic.get('name', 'topic').lower().replace(' ', '-') if self.current_topic else 'unknown'
        return f"{topic_name}-{self.current_difficulty}-{self.activity_counter:03d}"

    def record_correct(self):
        self.consecutive_correct += 1
        self.consecutive_incorrect = 0

    def record_incorrect(self):
        self.consecutive_incorrect += 1
        self.consecutive_correct = 0

    def to_dict(self) -> dict:
        return {
            'session_uuid': self.session_uuid,
            'child_id': self.child_id,
            'state': self.state,
            'current_topic': self.current_topic,
            'current_activity': self.current_activity,
            'activity_counter': self.activity_counter,
            'current_difficulty': self.current_difficulty,
            'mastery_percentage': self.mastery_percentage,
            'consecutive_correct': self.consecutive_correct,
            'consecutive_incorrect': self.consecutive_incorrect,
            'hint_used_this_activity': self.hint_used_this_activity,
            'attempt_number': self.attempt_number,
            'mood': self.mood,
            'engagement_score': self.engagement_score,
            'pending_attempts': self.pending_attempts,
            'up_next_topics': self.up_next_topics,
            'custom_curriculum_topics': self.custom_curriculum_topics
        }

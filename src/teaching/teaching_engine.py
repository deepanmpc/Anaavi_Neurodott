"""
LaRa Teaching Engine Orchestrator

Controls the teaching flow during a live session:
    Load child profile
    -> Load assigned curriculum
    -> Pick one topic
    -> Teach small lesson
    -> Give activity/question
    -> Evaluate child answer
    -> Adjust difficulty
    -> Update child progress database
    -> Repeat until topic is mastered
    -> Move to next topic

All teaching decisions are deterministic.
The LLM can only render child-friendly wording from structured actions.
"""

import logging
import time
from typing import Optional, Callable

from src.teaching.teaching_state import TeachingState
from src.teaching.curriculum_client import CurriculumClient
from src.teaching.activity_generator import ActivityGenerator
from src.teaching.answer_evaluator import AnswerEvaluator
from src.teaching.mastery_policy import MasteryPolicy

log = logging.getLogger(__name__)


class TeachingEngine:
    """
    Main teaching orchestrator for LaRa sessions.
    
    Manages the teaching state machine and coordinates between:
    - CurriculumClient (backend API)
    - ActivityGenerator (deterministic activity templates)
    - AnswerEvaluator (deterministic answer checking)
    - MasteryPolicy (deterministic difficulty adaptation)
    
    Emits events via a callback for the WebSocket bridge.
    """
    
    def __init__(self, emit_event: Optional[Callable] = None):
        """
        Args:
            emit_event: Callback function(event_type: str, payload: dict)
                        Used to send events to the WebSocket bridge.
        """
        self.state = TeachingState()
        self.curriculum_client = CurriculumClient()
        self.activity_generator = ActivityGenerator()
        self.answer_evaluator = AnswerEvaluator()
        self.mastery_policy = MasteryPolicy()
        self._emit = emit_event or self._noop_emit
        self._active = False
        log.info("[TeachingEngine] Initialized")
    
    def _noop_emit(self, event_type: str, payload: dict):
        """Default no-op emitter when no callback is registered."""
        log.debug(f"[TeachingEngine] Event (no listener): {event_type}")
    
    # ── Session Lifecycle ──
    
    def start_teaching(self, child_id: int, session_uuid: str):
        """
        Begin the teaching flow for a child.
        
        Steps:
        1. Load child context (curriculum queue from backend)
        2. Select the active topic
        3. Introduce the topic
        4. Generate first activity
        """
        log.info(f"[TeachingEngine] Starting teaching for child {child_id}, session {session_uuid}")
        self.state = TeachingState(session_uuid=session_uuid, child_id=child_id)
        self._active = True
        
        # LOAD_CHILD_CONTEXT
        self.state.transition_to('LOAD_CHILD_CONTEXT')
        queue = self.curriculum_client.get_queue(child_id)
        
        if queue.get('activeTopic') is None:
            # No curriculum assigned — try assigning defaults
            log.info("[TeachingEngine] No active topic. Assigning default topics.")
            self.curriculum_client.assign_default_topics(child_id)
            queue = self.curriculum_client.get_queue(child_id)
        
        if queue.get('activeTopic') is None:
            # Still nothing — emit message and stay idle
            self._emit('teaching_no_curriculum', {
                'message': 'No curriculum topics are assigned. Ask your teacher to set some up!'
            })
            self._active = False
            self.state.transition_to('IDLE')
            return
        
        self.state.current_topic = queue['activeTopic']
        self.state.up_next_topics = queue.get('upNext', [])
        self.state.current_difficulty = queue['activeTopic'].get('currentDifficulty', 1)
        self.state.mastery_percentage = queue['activeTopic'].get('masteryPercentage', 0)
        
        # SELECT_TOPIC
        self.state.transition_to('SELECT_TOPIC')
        self._emit('teaching_topic_selected', {
            'topic': self.state.current_topic['name'],
            'curriculumArea': self.state.current_topic.get('area', 'General'),
            'difficulty': self.state.current_difficulty,
            'masteryPercentage': self.state.mastery_percentage,
            'status': self.state.current_topic.get('status', 'IN_PROGRESS')
        })
        
        # INTRODUCE_TOPIC
        self.state.transition_to('INTRODUCE_TOPIC')
        intro = self.activity_generator.get_introduction(self.state.current_topic['name'])
        self._emit('teaching_topic_introduction', {
            'topic': self.state.current_topic['name'],
            'message': intro
        })
        
        # Generate first activity
        self._generate_next_activity()
    
    def stop_teaching(self):
        """Gracefully end the teaching session."""
        log.info("[TeachingEngine] Stopping teaching")
        self._active = False
        
        # Flush any pending attempts
        self._flush_pending_attempts()
        
        self.state.transition_to('END_SESSION')
        self._emit('teaching_session_ended', {
            'topic': self.state.current_topic.get('name', '') if self.state.current_topic else '',
            'mastery_percentage': self.state.mastery_percentage,
            'activities_completed': self.state.activity_counter
        })
    
    def is_active(self) -> bool:
        """Check if teaching is currently active."""
        return self._active and self.state.state not in ('IDLE', 'END_SESSION')
    
    # ── Activity Flow ──
    
    def _generate_next_activity(self):
        """Generate and emit the next teaching activity."""
        if not self._active or not self.state.current_topic:
            return
        
        self.state.transition_to('ASK_ACTIVITY')
        self.state.activity_counter += 1
        self.state.hint_used_this_activity = False
        
        # Check for custom curriculum activities
        custom = self.state.custom_curriculum_topics if self.state.custom_curriculum_topics else None
        
        activity = self.activity_generator.generate(
            topic_name=self.state.current_topic['name'],
            difficulty=self.state.current_difficulty,
            activity_counter=self.state.activity_counter,
            custom_activities=custom
        )
        
        if activity is None:
            log.warning("[TeachingEngine] Failed to generate activity. Pausing.")
            self.state.transition_to('PAUSE_OR_RECOVERY')
            self._emit('teaching_feedback', {
                'message': "Let's take a little break. We can try again in a moment.",
                'nextAction': 'PAUSE'
            })
            return
        
        self.state.current_activity = activity
        self.state.attempt_number = 0
        
        self.state.transition_to('WAIT_FOR_CHILD_RESPONSE')
        
        # Emit activity to frontend — WITHOUT expected_answer
        self._emit('teaching_activity_started', {
            'activityId': activity['activity_id'],
            'topic': activity['topic'],
            'curriculumArea': activity.get('curriculum_area', 'General'),
            'difficulty': activity['difficulty'],
            'activityType': activity['activity_type'],
            'instruction': activity['instruction'],
            'visualItems': activity.get('visual_items', []),
            'choices': activity.get('choices', []),
            'masteryPercentage': self.state.mastery_percentage
        })
        
        log.info(f"[TeachingEngine] Activity started: {activity['activity_id']}")
    
    def handle_answer(self, answer: str, activity_id: str = None):
        """
        Process a child's answer to the current activity.
        """
        if not self._active or not self.state.current_activity:
            log.warning("[TeachingEngine] Answer received but no active activity.")
            return
        
        if activity_id and activity_id != self.state.current_activity.get('activity_id'):
            log.warning(f"[TeachingEngine] Activity ID mismatch: {activity_id} vs {self.state.current_activity.get('activity_id')}")
            return
        
        self.state.transition_to('EVALUATE_RESPONSE')
        self.state.attempt_number += 1
        
        norm_ans = answer.lower().strip() if answer else ""
        
        # Fallback: No answer
        if not norm_ans:
            if self.state.attempt_number == 1:
                self._emit('teaching_feedback', {
                    'activityId': self.state.current_activity['activity_id'],
                    'correct': False, 'score': 0.0,
                    'message': "I didn't quite catch that. Can you say it again?",
                    'nextAction': 'RETRY'
                })
                self.state.transition_to('WAIT_FOR_CHILD_RESPONSE')
            elif self.state.attempt_number == 2:
                self.state.hint_used_this_activity = True
                hint = self.activity_generator.get_hint(self.state.current_activity.get('activity_type', ''))
                self._emit('teaching_feedback', {
                    'activityId': self.state.current_activity['activity_id'],
                    'correct': False, 'score': 0.0,
                    'message': f"Let me help! {hint}",
                    'nextAction': 'RETRY'
                })
                self.state.transition_to('WAIT_FOR_CHILD_RESPONSE')
            else:
                self._emit('teaching_feedback', {
                    'activityId': self.state.current_activity['activity_id'],
                    'correct': False, 'score': 0.0,
                    'message': "Let's take a little break and move on.",
                    'nextAction': 'NEXT_ACTIVITY'
                })
                self._post_attempt(False, 0.0)
                self.state.transition_to('ADAPT_DIFFICULTY')
                self.state.current_difficulty = max(1, self.state.current_difficulty - 1)
                self._generate_next_activity()
            return

        # Fallback: Unclear answer
        if norm_ans == '[unclear]' or norm_ans == '?':
            if self.state.attempt_number == 1:
                self._emit('teaching_feedback', {
                    'activityId': self.state.current_activity['activity_id'],
                    'correct': False, 'score': 0.0,
                    'message': "I'm not sure I understood. Could you say that one more time?",
                    'nextAction': 'RETRY'
                })
                self.state.transition_to('WAIT_FOR_CHILD_RESPONSE')
            else:
                self._emit('teaching_feedback', {
                    'activityId': self.state.current_activity['activity_id'],
                    'correct': False, 'score': 0.0,
                    'message': "Let's try something a bit different.",
                    'nextAction': 'NEXT_ACTIVITY'
                })
                self._post_attempt(False, 0.0)
                self.state.transition_to('ADAPT_DIFFICULTY')
                self._generate_next_activity()
            return
        
        # Evaluate
        result = self.answer_evaluator.evaluate(
            expected=self.state.current_activity.get('expected_answer', ''),
            given=answer,
            activity_type=self.state.current_activity.get('activity_type', 'MULTIPLE_CHOICE')
        )
        
        correct = result['correct']
        score = result['score']
        
        # Update streaks
        if correct:
            self.state.record_correct()
        else:
            self.state.record_incorrect()
        
        # GIVE_FEEDBACK
        self.state.transition_to('GIVE_FEEDBACK')
        expected = self.state.current_activity.get('expected_answer', '')
        feedback_message = self.activity_generator.get_feedback(correct, expected)
        
        self._emit('teaching_answer_received', {
            'activityId': self.state.current_activity['activity_id'],
            'correct': correct,
            'score': score,
            'givenAnswer': answer
        })
        
        # Fallback: Low Engagement
        if self.state.engagement_score < 0.3:
            self._emit('teaching_feedback', {
                'activityId': self.state.current_activity['activity_id'],
                'correct': correct, 'score': score,
                'message': "You seem a bit distracted. Let's pause for a moment.",
                'nextAction': 'PAUSE'
            })
            self._post_attempt(correct, score)
            self._active = False
            return
            
        # Fallback: Frustrated or sad
        if self.state.mood in ('frustrated', 'sad'):
            self._emit('teaching_feedback', {
                'activityId': self.state.current_activity['activity_id'],
                'correct': correct, 'score': score,
                'message': "It's okay! We can take a short break.",
                'nextAction': 'PAUSE'
            })
            self._post_attempt(correct, score)
            self._active = False
            return
        
        # Determine next action
        if correct:
            next_action = 'NEXT_ACTIVITY'
        elif self.state.attempt_number >= 2:
            next_action = 'NEXT_ACTIVITY'  # Move on after 2 failed attempts
        else:
            next_action = 'RETRY'  # Give another chance
        
        self._emit('teaching_feedback', {
            'activityId': self.state.current_activity['activity_id'],
            'correct': correct,
            'score': score,
            'message': feedback_message,
            'nextAction': next_action
        })
        
        # Post attempt to backend
        self._post_attempt(correct, score)
        
        # ADAPT_DIFFICULTY
        self.state.transition_to('ADAPT_DIFFICULTY')
        direction = self.mastery_policy.decide_difficulty_change(self.state)
        old_diff = self.state.current_difficulty
        new_diff = self.mastery_policy.apply_difficulty_change(self.state, direction)
        
        if new_diff != old_diff:
            self.state.current_difficulty = new_diff
            self._emit('teaching_difficulty_changed', {
                'topic': self.state.current_topic.get('name', ''),
                'oldDifficulty': old_diff,
                'newDifficulty': new_diff,
                'direction': direction
            })
            log.info(f"[TeachingEngine] Difficulty changed: {old_diff} -> {new_diff} ({direction})")
        
        # CHECK_TOPIC_MASTERY
        self.state.transition_to('CHECK_TOPIC_MASTERY')
        if self.state.mastery_percentage >= 90:
            self._handle_topic_mastered()
        elif next_action == 'NEXT_ACTIVITY':
            self._generate_next_activity()
        else:
            # RETRY: child gets another attempt at the same activity
            self.state.transition_to('WAIT_FOR_CHILD_RESPONSE')
            self._emit('teaching_feedback', {
                'message': "Let's try that one more time! You can do it!",
                'nextAction': 'RETRY'
            })

    def handle_hint_request(self):
        """Handle a hint request from the child."""
        if not self.state.current_activity:
            return
        
        self.state.hint_used_this_activity = True
        hint = self.activity_generator.get_hint(
            self.state.current_activity.get('activity_type', '')
        )
        
        self._emit('teaching_hint_used', {
            'activityId': self.state.current_activity['activity_id'],
            'hint': hint
        })
        log.info("[TeachingEngine] Hint provided")
    
    def handle_repeat_request(self):
        """Handle a repeat request — re-emit the current activity."""
        if not self.state.current_activity:
            return
        
        self._emit('teaching_activity_started', {
            'activityId': self.state.current_activity['activity_id'],
            'topic': self.state.current_activity['topic'],
            'curriculumArea': self.state.current_activity.get('curriculum_area', 'General'),
            'difficulty': self.state.current_activity['difficulty'],
            'activityType': self.state.current_activity['activity_type'],
            'instruction': self.state.current_activity['instruction'],
            'visualItems': self.state.current_activity.get('visual_items', []),
            'choices': self.state.current_activity.get('choices', []),
            'masteryPercentage': self.state.mastery_percentage
        })
        log.info("[TeachingEngine] Activity repeated")
    
    def update_mood(self, mood: str, engagement_score: float):
        """
        Update the child's current mood and engagement.
        Called by the main pipeline when mood/vision data changes.
        """
        self.state.mood = mood
        self.state.engagement_score = engagement_score
        
        # Check for frustration/disengagement -> pause teaching
        if mood in ('frustrated', 'sad') and engagement_score < 0.3:
            if self.state.state == 'WAIT_FOR_CHILD_RESPONSE':
                log.info("[TeachingEngine] Child appears frustrated/disengaged. Pausing.")
                self.state.transition_to('PAUSE_OR_RECOVERY')
                self._emit('teaching_feedback', {
                    'message': "It's okay to take a break! We can come back to this whenever you're ready.",
                    'nextAction': 'PAUSE'
                })
    
    def resume_teaching(self):
        """Resume teaching after a pause."""
        if self.state.state == 'PAUSE_OR_RECOVERY':
            log.info("[TeachingEngine] Resuming teaching")
            self._generate_next_activity()
    
    # ── Custom Curriculum ──
    
    def set_custom_activities(self, activities: list):
        """
        Set custom curriculum activities from uploaded PDF.
        These will be used instead of built-in templates.
        """
        self.state.custom_curriculum_topics = activities
        log.info(f"[TeachingEngine] Loaded {len(activities)} custom activities")
    
    # ── Internal Helpers ──
    
    def _handle_topic_mastered(self):
        """Handle a topic reaching mastery threshold."""
        self.state.transition_to('MOVE_NEXT_TOPIC')
        
        current_name = self.state.current_topic.get('name', '')
        next_topic_name = ''
        
        if self.state.up_next_topics:
            next_topic_name = self.state.up_next_topics[0].get('name', '')
        
        self._emit('teaching_topic_mastered', {
            'topic': current_name,
            'masteryPercentage': self.state.mastery_percentage,
            'nextTopic': next_topic_name
        })
        
        log.info(f"[TeachingEngine] Topic mastered: {current_name}")
        
        # Load next topic
        if self.state.child_id:
            queue = self.curriculum_client.get_queue(self.state.child_id)
            if queue.get('activeTopic'):
                self.state.current_topic = queue['activeTopic']
                self.state.up_next_topics = queue.get('upNext', [])
                self.state.current_difficulty = queue['activeTopic'].get('currentDifficulty', 1)
                self.state.mastery_percentage = queue['activeTopic'].get('masteryPercentage', 0)
                self.state.consecutive_correct = 0
                self.state.consecutive_incorrect = 0
                self.state.activity_counter = 0
                
                # Introduce new topic
                intro = self.activity_generator.get_introduction(self.state.current_topic['name'])
                self._emit('teaching_topic_selected', {
                    'topic': self.state.current_topic['name'],
                    'curriculumArea': self.state.current_topic.get('area', 'General'),
                    'difficulty': self.state.current_difficulty,
                    'masteryPercentage': self.state.mastery_percentage,
                    'status': 'IN_PROGRESS'
                })
                self._emit('teaching_topic_introduction', {
                    'topic': self.state.current_topic['name'],
                    'message': intro
                })
                
                self._generate_next_activity()
            else:
                self._emit('teaching_feedback', {
                    'message': "You've finished all your topics! Amazing work! 🎉",
                    'nextAction': 'END'
                })
                self.state.transition_to('END_SESSION')
                self._active = False
    
    def _post_attempt(self, correct: bool, score: float):
        """Post an attempt result to the backend."""
        if not self.state.current_topic or not self.state.current_activity:
            return
        
        attempt_data = {
            'childId': self.state.child_id,
            'sessionUuid': self.state.session_uuid,
            'assignmentId': self.state.current_topic.get('assignmentId', -1),
            'topicName': self.state.current_topic.get('name', ''),
            'curriculumArea': self.state.current_topic.get('area', 'General'),
            'activityId': self.state.current_activity.get('activity_id', ''),
            'activityType': self.state.current_activity.get('activity_type', ''),
            'difficulty': self.state.current_difficulty,
            'correct': correct,
            'score': score,
            'hintUsed': self.state.hint_used_this_activity,
            'attemptNumber': self.state.attempt_number,
            'engagementScore': self.state.engagement_score,
            'mood': self.state.mood
        }
        
        result = self.curriculum_client.post_attempt(attempt_data)
        
        if result is None:
            # Backend unavailable — store for later sync
            self.state.pending_attempts.append(attempt_data)
            log.warning("[TeachingEngine] Attempt stored locally for later sync.")
            self._emit('teaching_progress_updated', {
                'topic': self.state.current_topic.get('name', ''),
                'difficulty': self.state.current_difficulty,
                'masteryPercentage': self.state.mastery_percentage,
                'attemptCount': self.state.activity_counter,
                'successRate': 0,
                'syncPending': True
            })
        else:
            # Update local mastery from backend response
            self.state.mastery_percentage = result.get('masteryPercentage', self.state.mastery_percentage)
            
            self.state.transition_to('UPDATE_PROGRESS')
            self._emit('teaching_progress_updated', {
                'topic': self.state.current_topic.get('name', ''),
                'difficulty': self.state.current_difficulty,
                'masteryPercentage': self.state.mastery_percentage,
                'attemptCount': result.get('attemptCount', self.state.activity_counter),
                'successRate': result.get('successRate', 0),
                'syncPending': False
            })
    
    def _flush_pending_attempts(self):
        """Try to sync any pending attempts with the backend."""
        if not self.state.pending_attempts:
            return
        
        log.info(f"[TeachingEngine] Flushing {len(self.state.pending_attempts)} pending attempts")
        remaining = []
        for attempt in self.state.pending_attempts:
            result = self.curriculum_client.post_attempt(attempt)
            if result is None:
                remaining.append(attempt)
        
        self.state.pending_attempts = remaining
        if remaining:
            log.warning(f"[TeachingEngine] {len(remaining)} attempts still pending")
        else:
            log.info("[TeachingEngine] All pending attempts synced")
    
    def get_teaching_summary(self) -> dict:
        """Get a summary of the current teaching state for session reports."""
        return {
            'active': self._active,
            'state': self.state.state,
            'topic': self.state.current_topic.get('name', '') if self.state.current_topic else None,
            'difficulty': self.state.current_difficulty,
            'mastery_percentage': self.state.mastery_percentage,
            'activities_completed': self.state.activity_counter,
            'consecutive_correct': self.state.consecutive_correct,
            'consecutive_incorrect': self.state.consecutive_incorrect,
            'pending_sync_count': len(self.state.pending_attempts)
        }

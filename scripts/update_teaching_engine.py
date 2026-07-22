import sys
import re

file_path = "src/teaching/teaching_engine.py"
with open(file_path, "r") as f:
    content = f.read()

# Replace handle_answer
handle_answer_new = """
    def handle_answer(self, answer: str, activity_id: str = None):
        \"\"\"
        Process a child's answer to the current activity.
        \"\"\"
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
"""

# Extract the old handle_answer up to the definition of handle_hint_request
pattern = re.compile(r'    def handle_answer\(self, answer: str, activity_id: str = None\):.*?    def handle_hint_request\(self\):', re.DOTALL)
match = pattern.search(content)
if match:
    old_code = match.group(0)
    new_code = handle_answer_new.strip('\n') + '\n\n    def handle_hint_request(self):'
    content = content.replace(old_code, new_code)
    
    with open(file_path, "w") as f:
        f.write(content)
    print("handle_answer successfully updated.")
else:
    print("Could not find handle_answer.")


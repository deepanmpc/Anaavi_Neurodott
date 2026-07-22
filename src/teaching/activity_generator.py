"""
Activity Generator for the LaRa Teaching Engine.
This module generates deterministic teaching activities for various topics,
using warm, gentle, and conversational language.
"""

import random
import logging
from typing import Optional

log = logging.getLogger(__name__)

# Built-in activity templates per topic and difficulty
# Each template is a dict with keys: instruction, visual_items, choices, expected_answer, activity_type
# Instructions should be warm, friendly, conversational

COUNTING_TEMPLATES = {
    1: [
        {
            'instruction': 'Hey! Can you count the stars with me? How many stars do you see?',
            'visual_items': ['star', 'star'],
            'choices': ['1', '2', '3'],
            'expected_answer': '2',
            'activity_type': 'COUNT_OBJECTS'
        },
        {
            'instruction': 'Look at these cute apples! How many apples are there?',
            'visual_items': ['apple', 'apple', 'apple'],
            'choices': ['2', '3', '4'],
            'expected_answer': '3',
            'activity_type': 'COUNT_OBJECTS'
        },
        {
            'instruction': 'I see some flowers! Can you count them for me?',
            'visual_items': ['flower'],
            'choices': ['1', '2', '3'],
            'expected_answer': '1',
            'activity_type': 'COUNT_OBJECTS'
        },
    ],
    2: [
        {
            'instruction': 'Wow, look at all these butterflies! How many do you see?',
            'visual_items': ['butterfly', 'butterfly', 'butterfly', 'butterfly'],
            'choices': ['3', '4', '5'],
            'expected_answer': '4',
            'activity_type': 'COUNT_OBJECTS'
        },
        {
            'instruction': 'Can you count these colorful balls for me?',
            'visual_items': ['ball', 'ball', 'ball', 'ball', 'ball'],
            'choices': ['4', '5', '6'],
            'expected_answer': '5',
            'activity_type': 'COUNT_OBJECTS'
        },
    ],
    3: [
        {
            'instruction': 'There are so many fish swimming! Can you count them all?',
            'visual_items': ['fish'] * 7,
            'choices': ['6', '7', '8'],
            'expected_answer': '7',
            'activity_type': 'COUNT_OBJECTS'
        },
        {
            'instruction': 'Look at the birds in the sky! How many birds can you count?',
            'visual_items': ['bird'] * 8,
            'choices': ['7', '8', '9'],
            'expected_answer': '8',
            'activity_type': 'COUNT_OBJECTS'
        },
    ],
    4: [
        {
            'instruction': 'Look at all these shiny coins! If we count them together, how many do we have?',
            'visual_items': ['coin'] * 9,
            'choices': ['8', '9', '10'],
            'expected_answer': '9',
            'activity_type': 'COUNT_OBJECTS'
        },
        {
            'instruction': 'Look at the busy little bees! How many bees are buzzing around?',
            'visual_items': ['bee'] * 10,
            'choices': ['9', '10', '11'],
            'expected_answer': '10',
            'activity_type': 'COUNT_OBJECTS'
        },
    ],
    5: [
        {
            'instruction': 'Wow, a whole bunch of pretty shells on the beach! Can you help me count every single one?',
            'visual_items': ['shell'] * 12,
            'choices': ['11', '12', '13'],
            'expected_answer': '12',
            'activity_type': 'COUNT_OBJECTS'
        },
        {
            'instruction': 'There are so many tiny ladybugs here! Let\'s count them carefully. How many do you see?',
            'visual_items': ['ladybug'] * 15,
            'choices': ['14', '15', '16'],
            'expected_answer': '15',
            'activity_type': 'COUNT_OBJECTS'
        },
    ],
}

SHAPES_TEMPLATES = {
    1: [
        {
            'instruction': 'This shape has three sides. What shape is it? Let\'s figure it out together!',
            'visual_items': ['triangle'],
            'choices': ['Circle', 'Triangle', 'Square'],
            'expected_answer': 'triangle',
            'activity_type': 'MULTIPLE_CHOICE'
        },
        {
            'instruction': 'This shape is round like a ball! What do you think it is?',
            'visual_items': ['circle'],
            'choices': ['Circle', 'Square', 'Triangle'],
            'expected_answer': 'circle',
            'activity_type': 'MULTIPLE_CHOICE'
        },
        {
            'instruction': 'This shape has four equal sides. What is it called?',
            'visual_items': ['square'],
            'choices': ['Triangle', 'Circle', 'Square'],
            'expected_answer': 'square',
            'activity_type': 'MULTIPLE_CHOICE'
        },
    ],
    2: [
        {
            'instruction': 'Is this shape a rectangle? It has four sides but they are not all the same!',
            'visual_items': ['rectangle'],
            'choices': ['Yes', 'No'],
            'expected_answer': 'yes',
            'activity_type': 'YES_NO'
        },
        {
            'instruction': 'How many corners does a triangle have? Let\'s count together!',
            'visual_items': ['triangle'],
            'choices': ['2', '3', '4'],
            'expected_answer': '3',
            'activity_type': 'MULTIPLE_CHOICE'
        },
    ],
    3: [
        {
            'instruction': 'A shape with five sides is called a... Do you remember?',
            'visual_items': ['pentagon'],
            'choices': ['Hexagon', 'Pentagon', 'Octagon'],
            'expected_answer': 'pentagon',
            'activity_type': 'MULTIPLE_CHOICE'
        },
        {
            'instruction': 'Does a circle have any corners? What do you think?',
            'visual_items': ['circle'],
            'choices': ['Yes', 'No'],
            'expected_answer': 'no',
            'activity_type': 'YES_NO'
        },
    ],
    4: [
        {
            'instruction': 'This shape looks like a stretched-out circle, sort of like an egg! Do you know what we call it?',
            'visual_items': ['oval'],
            'choices': ['Circle', 'Oval', 'Square'],
            'expected_answer': 'oval',
            'activity_type': 'MULTIPLE_CHOICE'
        },
        {
            'instruction': 'A shape with six sides is very special. Honeycombs are made of these! What is it called?',
            'visual_items': ['hexagon'],
            'choices': ['Pentagon', 'Hexagon', 'Octagon'],
            'expected_answer': 'hexagon',
            'activity_type': 'MULTIPLE_CHOICE'
        },
    ],
}

VOCABULARY_TEMPLATES = {
    1: [
        {
            'instruction': 'What animal says "meow"? I\'ll give you a hint - it\'s soft and fluffy!',
            'visual_items': ['cat'],
            'choices': ['Dog', 'Cat', 'Bird'],
            'expected_answer': 'cat',
            'activity_type': 'MULTIPLE_CHOICE'
        },
        {
            'instruction': 'Which one of these is a fruit? Something yummy you can eat!',
            'visual_items': ['apple'],
            'choices': ['Chair', 'Apple', 'Car'],
            'expected_answer': 'apple',
            'activity_type': 'MULTIPLE_CHOICE'
        },
        {
            'instruction': 'What color is the sky on a sunny day?',
            'visual_items': ['sky'],
            'choices': ['Blue', 'Green', 'Red'],
            'expected_answer': 'blue',
            'activity_type': 'MULTIPLE_CHOICE'
        },
    ],
    2: [
        {
            'instruction': 'Is "happy" the opposite of "sad"? What do you think?',
            'visual_items': ['happy_face', 'sad_face'],
            'choices': ['Yes', 'No'],
            'expected_answer': 'yes',
            'activity_type': 'YES_NO'
        },
        {
            'instruction': 'Which word means a place where you can read books?',
            'visual_items': ['library'],
            'choices': ['Kitchen', 'Library', 'Garden'],
            'expected_answer': 'library',
            'activity_type': 'MULTIPLE_CHOICE'
        },
    ],
    3: [
        {
            'instruction': 'What do we call a baby dog? I know you know this one!',
            'visual_items': ['puppy'],
            'choices': ['Kitten', 'Puppy', 'Cub'],
            'expected_answer': 'puppy',
            'activity_type': 'MULTIPLE_CHOICE'
        },
        {
            'instruction': 'Which season comes after summer?',
            'visual_items': ['autumn_leaves'],
            'choices': ['Spring', 'Autumn', 'Winter'],
            'expected_answer': 'autumn',
            'activity_type': 'MULTIPLE_CHOICE'
        },
    ],
}

TOPIC_TEMPLATES = {
    'Counting': COUNTING_TEMPLATES,
    'Shapes': SHAPES_TEMPLATES,
    'Vocabulary': VOCABULARY_TEMPLATES,
}

# Warm introduction templates per topic
TOPIC_INTRODUCTIONS = {
    'Counting': [
        "Let's have some fun with numbers today! I love counting things.",
        "Numbers are everywhere! Want to count some things with me?",
        "Hey there! Are you ready to do some counting? It's going to be fun!",
    ],
    'Shapes': [
        "Shapes are so cool! Let's look at some together.",
        "Did you know shapes are all around us? Let's explore!",
        "I love shapes! Want to learn about them with me?",
    ],
    'Vocabulary': [
        "Words are amazing! Let's learn some new ones together.",
        "I know lots of cool words. Want me to share some with you?",
        "Let's play a word game! It's going to be super fun.",
    ],
}

# Friendly feedback templates
CORRECT_FEEDBACK = [
    "That's right! You're doing great!",
    "Wonderful! You got it!",
    "Yes! Excellent work!",
    "Amazing! You're so smart!",
    "Perfect! I knew you could do it!",
    "Hooray! That's the right answer!",
]

INCORRECT_FEEDBACK = [
    "Not quite, but that's okay! The answer is {answer}. Let's keep going!",
    "Good try! The right answer is {answer}. You'll get the next one!",
    "Almost! It's actually {answer}. Don't worry, you're learning!",
    "That was a tricky one! The answer is {answer}. You're doing well!",
]

HINT_TEMPLATES = {
    'COUNT_OBJECTS': "Try counting each one slowly. Point to each one as you count!",
    'MULTIPLE_CHOICE': "Take your time and think about each choice carefully.",
    'YES_NO': "Think about what you know. There's no rush!",
    'SIMPLE_SPOKEN_ANSWER': "Say what you think! There are no wrong answers when you try.",
}

class ActivityGenerator:
    def __init__(self):
        self._used_indices = {}  # topic -> set of used template indices per difficulty
        self._feedback_counter = 0
        self._intro_counter = 0
    
    def generate(self, topic_name: str, difficulty: int, activity_counter: int,
                 custom_activities: Optional[list] = None) -> Optional[dict]:
        """
        Generate one activity for the given topic and difficulty.
        
        If custom_activities is provided (from PDF curriculum upload),
        use those instead of built-in templates.
        
        Returns dict with keys:
        - activity_id, topic, curriculum_area, difficulty, activity_type,
          instruction, visual_items, choices, expected_answer, mastery_percentage
        
        Does NOT include expected_answer in the frontend-facing event.
        The expected_answer is kept internally for the evaluator.
        """
        # 1. Try custom activities first
        if custom_activities:
            return self._generate_from_custom(topic_name, difficulty, activity_counter, custom_activities)
        
        # 2. Try built-in templates
        templates = TOPIC_TEMPLATES.get(topic_name, {})
        if not templates:
            # Unknown topic — generate a simple spoken answer activity
            return self._generate_fallback(topic_name, difficulty, activity_counter)
        
        # Get templates for this difficulty, fallback to closest available
        diff_templates = templates.get(difficulty)
        if not diff_templates:
            # Find closest difficulty
            available = sorted(templates.keys())
            closest = min(available, key=lambda d: abs(d - difficulty))
            diff_templates = templates[closest]
            log.info(f'[ActivityGen] No templates for {topic_name} diff={difficulty}, using diff={closest}')
        
        # Pick a template (cycle through to avoid repetition)
        key = f'{topic_name}_{difficulty}'
        if key not in self._used_indices:
            self._used_indices[key] = set()
        
        used = self._used_indices[key]
        available_indices = [i for i in range(len(diff_templates)) if i not in used]
        if not available_indices:
            # All used, reset
            self._used_indices[key] = set()
            available_indices = list(range(len(diff_templates)))
        
        idx = available_indices[0]  # Deterministic: always pick first available
        self._used_indices[key].add(idx)
        
        template = diff_templates[idx]
        topic_area = 'Math' if topic_name in ('Counting', 'Shapes', 'Patterns', 'Addition', 'Subtraction') else 'Language' if topic_name == 'Vocabulary' else 'General'
        
        activity_id = f"{topic_name.lower().replace(' ', '_')}-{difficulty}-{activity_counter:03d}"
        
        return {
            'activity_id': activity_id,
            'topic': topic_name,
            'curriculum_area': topic_area,
            'difficulty': difficulty,
            'activity_type': template['activity_type'],
            'instruction': template['instruction'],
            'visual_items': template.get('visual_items', []),
            'choices': template.get('choices', []),
            'expected_answer': template['expected_answer'],
        }
    
    def _generate_from_custom(self, topic_name, difficulty, activity_counter, custom_activities):
        """Generate activity from custom uploaded curriculum content."""
        # Filter by difficulty if possible
        matching = [a for a in custom_activities if a.get('difficulty', 1) <= difficulty]
        if not matching:
            matching = custom_activities
        
        key = f'custom_{topic_name}_{difficulty}'
        if key not in self._used_indices:
            self._used_indices[key] = set()
        
        used = self._used_indices[key]
        available_indices = [i for i in range(len(matching)) if i not in used]
        if not available_indices:
            self._used_indices[key] = set()
            available_indices = list(range(len(matching)))
        
        idx = available_indices[0]
        self._used_indices[key].add(idx)
        
        activity = matching[idx]
        activity_id = f"custom_{topic_name.lower().replace(' ', '_')}-{difficulty}-{activity_counter:03d}"
        
        return {
            'activity_id': activity_id,
            'topic': topic_name,
            'curriculum_area': activity.get('curriculum_area', 'Custom'),
            'difficulty': difficulty,
            'activity_type': activity.get('activity_type', 'MULTIPLE_CHOICE'),
            'instruction': activity.get('instruction', f'Let\'s practice {topic_name} together!'),
            'visual_items': activity.get('visual_items', []),
            'choices': activity.get('choices', []),
            'expected_answer': activity.get('expected_answer', ''),
        }
    
    def _generate_fallback(self, topic_name, difficulty, activity_counter):
        """Generate a safe fallback activity for unknown topics."""
        activity_id = f"fallback_{topic_name.lower().replace(' ', '_')}-{difficulty}-{activity_counter:03d}"
        return {
            'activity_id': activity_id,
            'topic': topic_name,
            'curriculum_area': 'General',
            'difficulty': difficulty,
            'activity_type': 'SIMPLE_SPOKEN_ANSWER',
            'instruction': f"Let's talk about {topic_name}! Tell me something you know about it.",
            'visual_items': [],
            'choices': [],
            'expected_answer': '',  # Spoken answers accepted freely for fallback
        }
    
    def get_introduction(self, topic_name: str) -> str:
        """Get a warm introduction message for a topic, cycling through options."""
        intros = TOPIC_INTRODUCTIONS.get(topic_name, [
            f"Let's learn about {topic_name} together! It's going to be fun."
        ])
        idx = self._intro_counter % len(intros)
        self._intro_counter += 1
        return intros[idx]
    
    def get_hint(self, activity_type: str) -> str:
        """Get a hint message for the current activity type."""
        return HINT_TEMPLATES.get(activity_type, "Take your time. You're doing great!")
    
    def get_feedback(self, correct: bool, expected_answer: str = '') -> str:
        """Get friendly feedback text, cycling through options so it stays fresh."""
        self._feedback_counter += 1
        if correct:
            idx = self._feedback_counter % len(CORRECT_FEEDBACK)
            return CORRECT_FEEDBACK[idx]
        idx = self._feedback_counter % len(INCORRECT_FEEDBACK)
        return INCORRECT_FEEDBACK[idx].format(answer=expected_answer)

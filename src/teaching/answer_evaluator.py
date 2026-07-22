import re

class AnswerEvaluator:
    NUMBER_WORDS = {
        'zero': '0', 'one': '1', 'two': '2', 'three': '3', 'four': '4',
        'five': '5', 'six': '6', 'seven': '7', 'eight': '8', 'nine': '9', 'ten': '10'
    }

    YES_WORDS = {'yes', 'yeah', 'yep', 'yup', 'sure', 'correct', 'right'}
    NO_WORDS = {'no', 'nope', 'nah', 'wrong', 'incorrect'}

    @classmethod
    def evaluate(cls, expected: str, given: str, activity_type: str) -> dict:
        norm_expected = cls._normalize(expected)
        norm_given = cls._normalize(given)

        # For SIMPLE_SPOKEN_ANSWER with no expected answer, accept any non-empty response
        if not norm_expected and activity_type == 'SIMPLE_SPOKEN_ANSWER':
            is_correct = len(norm_given.strip()) > 0 if norm_given else True
            return {
                'correct': True,
                'score': 1.0,
                'normalized_given': norm_given,
                'normalized_expected': norm_expected
            }

        if activity_type == 'YES_NO':
            norm_expected = cls._map_yes_no(norm_expected)
            norm_given = cls._map_yes_no(norm_given)

        is_correct = (norm_expected == norm_given)
        
        return {
            'correct': is_correct,
            'score': 1.0 if is_correct else 0.0,
            'normalized_given': norm_given,
            'normalized_expected': norm_expected
        }

    @classmethod
    def _normalize(cls, text: str) -> str:
        if not text:
            return ""
        # Lowercase and strip whitespace
        text = text.lower().strip()
        # Remove punctuation
        text = re.sub(r'[.,?!]', '', text)
        
        # Map spoken numbers to digits (simple word replacement)
        words = text.split()
        mapped_words = [cls.NUMBER_WORDS.get(w, w) for w in words]
        return " ".join(mapped_words)

    @classmethod
    def _map_yes_no(cls, text: str) -> str:
        if text in cls.YES_WORDS:
            return 'yes'
        if text in cls.NO_WORDS:
            return 'no'
        return text

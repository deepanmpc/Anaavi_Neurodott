"""
Tests for the LaRa Teaching Engine Answer Evaluator.
All evaluations must be deterministic — no LLM grading.
"""

import sys
import os

# Add project root to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))

from src.teaching.answer_evaluator import AnswerEvaluator


def test_exact_match():
    ev = AnswerEvaluator()
    result = ev.evaluate('3', '3', 'MULTIPLE_CHOICE')
    assert result['correct'] is True
    assert result['score'] == 1.0


def test_case_insensitive():
    ev = AnswerEvaluator()
    result = ev.evaluate('Triangle', 'triangle', 'MULTIPLE_CHOICE')
    assert result['correct'] is True


def test_whitespace_handling():
    ev = AnswerEvaluator()
    result = ev.evaluate('3', '  3  ', 'COUNT_OBJECTS')
    assert result['correct'] is True


def test_spoken_number_word():
    ev = AnswerEvaluator()
    result = ev.evaluate('3', 'three', 'COUNT_OBJECTS')
    assert result['correct'] is True


def test_spoken_number_word_ten():
    ev = AnswerEvaluator()
    result = ev.evaluate('10', 'ten', 'COUNT_OBJECTS')
    assert result['correct'] is True


def test_spoken_zero():
    ev = AnswerEvaluator()
    result = ev.evaluate('0', 'zero', 'COUNT_OBJECTS')
    assert result['correct'] is True


def test_wrong_answer():
    ev = AnswerEvaluator()
    result = ev.evaluate('3', '5', 'MULTIPLE_CHOICE')
    assert result['correct'] is False
    assert result['score'] == 0.0


def test_yes_no_aliases_yes():
    ev = AnswerEvaluator()
    for alias in ['yes', 'yeah', 'yep', 'yup', 'sure', 'correct', 'right']:
        result = ev.evaluate('yes', alias, 'YES_NO')
        assert result['correct'] is True, f"Failed for alias: {alias}"


def test_yes_no_aliases_no():
    ev = AnswerEvaluator()
    for alias in ['no', 'nope', 'nah', 'wrong', 'incorrect']:
        result = ev.evaluate('no', alias, 'YES_NO')
        assert result['correct'] is True, f"Failed for alias: {alias}"


def test_yes_no_wrong():
    ev = AnswerEvaluator()
    result = ev.evaluate('yes', 'no', 'YES_NO')
    assert result['correct'] is False


def test_punctuation_removed():
    ev = AnswerEvaluator()
    result = ev.evaluate('cat', 'Cat!', 'MULTIPLE_CHOICE')
    assert result['correct'] is True


def test_empty_answer():
    ev = AnswerEvaluator()
    result = ev.evaluate('3', '', 'MULTIPLE_CHOICE')
    assert result['correct'] is False


def test_empty_expected_always_correct():
    """For spoken answers with no expected answer, accept anything."""
    ev = AnswerEvaluator()
    result = ev.evaluate('', 'anything at all', 'SIMPLE_SPOKEN_ANSWER')
    assert result['correct'] is True
    assert result['score'] == 1.0


if __name__ == '__main__':
    tests = [
        test_exact_match, test_case_insensitive, test_whitespace_handling,
        test_spoken_number_word, test_spoken_number_word_ten, test_spoken_zero,
        test_wrong_answer, test_yes_no_aliases_yes, test_yes_no_aliases_no,
        test_yes_no_wrong, test_punctuation_removed, test_empty_answer,
        test_empty_expected_always_correct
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

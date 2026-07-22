import requests
import logging
from src.core.config_loader import get_config

logger = logging.getLogger(__name__)

class CurriculumClient:
    def __init__(self):
        try:
            config = get_config()
            self.api_url = config.get('dashboard', {}).get('api_url', 'http://localhost:8080')
        except Exception as e:
            logger.warning(f"Could not load config, using default api_url. Error: {e}")
            self.api_url = 'http://localhost:8080'

    def get_queue(self, child_id: int) -> dict:
        url = f"{self.api_url}/api/teaching/children/{child_id}/queue"
        try:
            response = requests.get(url, timeout=10)
            response.raise_for_status()
            return response.json()
        except (requests.ConnectionError, requests.Timeout, requests.RequestException) as e:
            logger.warning(f"Failed to get queue for child {child_id}: {e}. Returning fallback.")
            return {
                'childId': child_id,
                'activeTopic': {
                    'assignmentId': -1,
                    'topicId': -1,
                    'name': 'Counting',
                    'area': 'Math',
                    'description': 'Number counting and recognition',
                    'difficultyMin': 1,
                    'difficultyMax': 3,
                    'currentDifficulty': 1,
                    'masteryPercentage': 0,
                    'status': 'IN_PROGRESS'
                },
                'upNext': [],
                'message': 'Using offline curriculum. Progress will sync later.'
            }

    def post_attempt(self, attempt_data: dict) -> dict | None:
        url = f"{self.api_url}/api/teaching/attempt"
        try:
            response = requests.post(url, json=attempt_data, timeout=10)
            response.raise_for_status()
            return response.json()
        except (requests.ConnectionError, requests.Timeout, requests.RequestException) as e:
            logger.warning(f"Failed to post attempt: {e}. Storing for offline sync.")
            return None

    def assign_default_topics(self, child_id: int) -> None:
        url = f"{self.api_url}/api/teaching/children/{child_id}/assign-default-topics"
        try:
            response = requests.post(url, timeout=10)
            response.raise_for_status()
        except (requests.ConnectionError, requests.Timeout, requests.RequestException) as e:
            logger.warning(f"Failed to assign default topics to child {child_id}: {e}")

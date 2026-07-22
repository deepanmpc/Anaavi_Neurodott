import logging
import re
import os
from typing import Optional

log = logging.getLogger(__name__)


class CurriculumUploader:
    """
    Extracts curriculum content from uploaded PDF files and converts them
    into structured teaching activities that LaRa can use.
    
    The extraction is rule-based for MVP. It looks for:
    - Section headings (topics)
    - Learning objectives
    - Key concepts and vocabulary
    - Questions and exercises
    
    The extracted content is transformed into gentle, conversational activities
    that align with LaRa's calm and encouraging interaction style.
    """
    
    UPLOAD_DIR = 'uploads/curriculum'
    
    def __init__(self):
        self._extracted_topics = {}  # filename -> list of extracted topics
    
    def extract_from_pdf(self, pdf_path: str) -> dict:
        """
        Extract curriculum content from a PDF file.
        
        Returns:
            {
                'filename': str,
                'topics': [
                    {
                        'name': 'Topic Name',
                        'area': 'Subject Area',
                        'description': 'Description',
                        'activities': [
                            {
                                'instruction': 'Friendly instruction text',
                                'activity_type': 'MULTIPLE_CHOICE',
                                'choices': [...],
                                'expected_answer': '...',
                                'visual_items': [...],
                                'difficulty': 1,
                                'curriculum_area': 'Custom'
                            }
                        ]
                    }
                ],
                'raw_text': str,
                'status': 'success' | 'error',
                'message': str
            }
        """
        try:
            text = self._read_pdf(pdf_path)
            if not text or len(text.strip()) < 10:
                return {
                    'filename': os.path.basename(pdf_path),
                    'topics': [],
                    'raw_text': '',
                    'status': 'error',
                    'message': 'Could not extract text from PDF. The file may be image-based or empty.'
                }
            
            topics = self._extract_topics(text)
            
            if not topics:
                # Fallback: treat the entire document as one topic
                topics = self._create_general_topic(text, pdf_path)
            
            # Convert topics to teaching activities
            for topic in topics:
                if not topic.get('activities'):
                    topic['activities'] = self._generate_activities_from_content(
                        topic.get('name', 'General'),
                        topic.get('content', ''),
                        topic.get('area', 'General')
                    )
            
            self._extracted_topics[os.path.basename(pdf_path)] = topics
            
            log.info(f"[CurriculumUploader] Extracted {len(topics)} topics from {os.path.basename(pdf_path)}")
            
            return {
                'filename': os.path.basename(pdf_path),
                'topics': topics,
                'raw_text': text[:500],  # Only store preview, not full transcript
                'status': 'success',
                'message': f'Successfully extracted {len(topics)} topic(s) with activities.'
            }
            
        except Exception as e:
            log.error(f"[CurriculumUploader] Error extracting PDF: {e}")
            return {
                'filename': os.path.basename(pdf_path),
                'topics': [],
                'raw_text': '',
                'status': 'error',
                'message': f'Error processing PDF: {str(e)}'
            }
    
    def _read_pdf(self, pdf_path: str) -> str:
        """Read text from PDF. Uses PyPDF2 if available, falls back to basic extraction."""
        try:
            import PyPDF2
            text_parts = []
            with open(pdf_path, 'rb') as f:
                reader = PyPDF2.PdfReader(f)
                for page in reader.pages:
                    page_text = page.extract_text()
                    if page_text:
                        text_parts.append(page_text)
            return '\n'.join(text_parts)
        except ImportError:
            log.warning("[CurriculumUploader] PyPDF2 not installed. Trying pdfminer.")
            try:
                from pdfminer.high_level import extract_text
                return extract_text(pdf_path)
            except ImportError:
                log.warning("[CurriculumUploader] No PDF library available. Trying basic read.")
                # Last resort: try to read as text
                try:
                    with open(pdf_path, 'r', encoding='utf-8', errors='ignore') as f:
                        return f.read()
                except Exception:
                    return ''
    
    def _extract_topics(self, text: str) -> list:
        """Extract topics from text using pattern matching on common curriculum structures."""
        topics = []
        
        # Common curriculum heading patterns
        heading_patterns = [
            r'(?:Chapter|Unit|Module|Lesson|Topic|Section)\s*\d*[.:]*\s*(.+)',
            r'(?:^|\n)\s*(\d+\.\s+[A-Z][^\n]+)',  # Numbered sections
            r'(?:^|\n)\s*([A-Z][A-Z\s]{3,}[A-Z])\s*(?:\n|$)',  # ALL CAPS headings
        ]
        
        sections = []
        for pattern in heading_patterns:
            matches = re.finditer(pattern, text, re.MULTILINE | re.IGNORECASE)
            for match in matches:
                heading = match.group(1).strip()
                start = match.end()
                sections.append((heading, start))
        
        if not sections:
            return []
        
        # Sort by position in text
        sections.sort(key=lambda x: x[1])
        
        # Extract content between headings
        for i, (heading, start) in enumerate(sections):
            end = sections[i + 1][1] if i + 1 < len(sections) else len(text)
            content = text[start:end].strip()
            
            if len(content) < 20:
                continue
            
            # Determine subject area from content
            area = self._detect_area(heading, content)
            
            topics.append({
                'name': self._clean_heading(heading),
                'area': area,
                'description': content[:200],
                'content': content,
                'activities': []
            })
        
        # Limit to reasonable number
        return topics[:20]
    
    def _create_general_topic(self, text: str, pdf_path: str) -> list:
        """Create a single general topic from the full document text."""
        name = os.path.splitext(os.path.basename(pdf_path))[0]
        name = name.replace('_', ' ').replace('-', ' ').title()
        area = self._detect_area(name, text)
        
        return [{
            'name': name,
            'area': area,
            'description': text[:200],
            'content': text,
            'activities': []
        }]
    
    def _detect_area(self, heading: str, content: str) -> str:
        """Detect the curriculum area from heading and content."""
        combined = (heading + ' ' + content[:300]).lower()
        
        math_keywords = ['math', 'number', 'count', 'addition', 'subtract', 'multiply', 'divide',
                        'shape', 'geometry', 'fraction', 'algebra', 'pattern', 'measure']
        language_keywords = ['language', 'reading', 'writing', 'vocabulary', 'grammar', 'phonics',
                           'letter', 'word', 'sentence', 'story', 'comprehension', 'spelling']
        social_keywords = ['social', 'emotion', 'feeling', 'friend', 'sharing', 'turn-taking',
                         'greeting', 'behavior', 'communication', 'conversation']
        science_keywords = ['science', 'animal', 'plant', 'weather', 'body', 'nature', 'earth',
                          'experiment', 'observe']
        cognitive_keywords = ['memory', 'attention', 'problem', 'thinking', 'sorting', 'matching',
                            'sequence', 'categoriz']
        
        scores = {
            'Math': sum(1 for k in math_keywords if k in combined),
            'Language': sum(1 for k in language_keywords if k in combined),
            'Social Skills': sum(1 for k in social_keywords if k in combined),
            'Science': sum(1 for k in science_keywords if k in combined),
            'Cognitive': sum(1 for k in cognitive_keywords if k in combined),
        }
        
        best = max(scores, key=scores.get)
        return best if scores[best] > 0 else 'General'
    
    def _clean_heading(self, heading: str) -> str:
        """Clean up a heading string."""
        # Remove numbering
        heading = re.sub(r'^\d+[.:]\s*', '', heading)
        # Trim
        heading = heading.strip()
        # Title case if all caps
        if heading.isupper():
            heading = heading.title()
        # Limit length
        return heading[:80]
    
    def _generate_activities_from_content(self, topic_name: str, content: str, area: str) -> list:
        """
        Generate teaching activities from extracted text content.
        
        This uses rule-based extraction to find:
        - Questions (lines ending with ?)
        - Key terms/definitions
        - Lists of items
        - True/false statements
        
        All activities are rewritten in a warm, conversational tone.
        """
        activities = []
        
        # Extract questions from content
        questions = re.findall(r'([^.!?\n]+\?)', content)
        for q in questions[:5]:  # Limit
            q = q.strip()
            if len(q) > 10:
                activities.append({
                    'instruction': self._make_friendly(q),
                    'activity_type': 'SIMPLE_SPOKEN_ANSWER',
                    'choices': [],
                    'expected_answer': '',  # Open-ended from PDF
                    'visual_items': [],
                    'difficulty': 1,
                    'curriculum_area': area
                })
        
        # Extract key terms (patterns like "Term: definition" or "Term - definition")
        definitions = re.findall(r'([A-Z][a-z]+(?:\s[a-z]+)?)\s*[:–—-]\s*([^.\n]+)', content)
        for term, definition in definitions[:5]:
            friendly_q = f"Do you know what {term.lower()} means? {self._make_friendly_hint(definition.strip())}"
            activities.append({
                'instruction': friendly_q,
                'activity_type': 'YES_NO',
                'choices': ['Yes', 'No'],
                'expected_answer': 'yes',
                'visual_items': [],
                'difficulty': 2,
                'curriculum_area': area
            })
        
        # Extract lists (items that could be choices)
        list_items = re.findall(r'(?:^|\n)\s*[•\-\*]\s*([^\n]+)', content)
        if len(list_items) >= 3:
            # Create a "which one" activity
            correct = list_items[0].strip()
            distractors = [item.strip() for item in list_items[1:3]]
            choices = [correct] + distractors
            # Don't shuffle - keep deterministic
            
            activities.append({
                'instruction': f"Let's think about {topic_name}! Which of these is correct?",
                'activity_type': 'MULTIPLE_CHOICE',
                'choices': choices,
                'expected_answer': correct.lower(),
                'visual_items': [],
                'difficulty': 1,
                'curriculum_area': area
            })
        
        # If no activities could be generated, create a simple conversational one
        if not activities:
            # Extract first meaningful sentence as a teaching point
            sentences = [s.strip() for s in content.split('.') if len(s.strip()) > 20]
            if sentences:
                teaching_point = sentences[0]
                activities.append({
                    'instruction': f"Let me tell you something interesting! {teaching_point}. Isn't that cool?",
                    'activity_type': 'YES_NO',
                    'choices': ['Yes', 'No'],
                    'expected_answer': 'yes',
                    'visual_items': [],
                    'difficulty': 1,
                    'curriculum_area': area
                })
        
        return activities
    
    def _make_friendly(self, question: str) -> str:
        """Transform a formal question into a friendly, conversational one."""
        # Add warm prefix
        prefixes = [
            "Let's think about this together! ",
            "Here's a fun question! ",
            "I have a question for you! ",
            "Let's figure this out! ",
        ]
        return prefixes[0] + question  # Deterministic
    
    def _make_friendly_hint(self, definition: str) -> str:
        """Create a friendly hint from a definition."""
        if len(definition) > 100:
            definition = definition[:100] + '...'
        return f"Here's a clue: {definition}"
    
    def get_topics_for_child(self, filename: str) -> list:
        """Get extracted topics for assignment to a child."""
        return self._extracted_topics.get(filename, [])
    
    def get_custom_activities(self, topic_name: str, filename: str) -> list:
        """Get custom activities for a specific topic from a specific uploaded file."""
        topics = self._extracted_topics.get(filename, [])
        for topic in topics:
            if topic.get('name') == topic_name:
                return topic.get('activities', [])
        return []

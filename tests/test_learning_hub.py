from pathlib import Path
import re
import unittest
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parents[1]
HUB = (ROOT / "learning-hub.html").read_text(encoding="utf-8")
ASSISTANT = (ROOT / "js" / "assistant.js").read_text(encoding="utf-8")
VISUAL_CSS = (ROOT / "css" / "learning-visuals.css").read_text(encoding="utf-8")
CARDS = re.findall(r'<article class="subject">.*?</article>', HUB, flags=re.DOTALL)


class LearningHubTests(unittest.TestCase):
    def test_catalogue_count_matches_published_total(self):
        self.assertEqual(len(CARDS), 22)
        self.assertIn("22 PRIORITY SUBJECTS", HUB)

    def test_every_subject_card_has_a_topic_link(self):
        for card in CARDS:
            title = re.search(r"<h3>(.*?)</h3>", card, flags=re.DOTALL)
            link = re.search(r'<a href="([^"]+)"', card)
            self.assertIsNotNone(title, card)
            self.assertIsNotNone(link, title.group(1) if title else card)
            parsed = urlsplit(link.group(1))
            self.assertEqual(parsed.path, "index.html")
            self.assertTrue(parse_qs(parsed.query).get("topic"), link.group(1))

    def test_igbo_and_yoruba_are_discoverable_and_connected(self):
        expected = {
            "Igbo Language": ("igbo language", "igbo alphabet", "createIgboAlphabetDiagram", "igbo-alphabet-diagram"),
            "Yoruba Language": ("yoruba language", "yoruba alphabet", "createYorubaAlphabetDiagram", "yoruba-language-diagram"),
        }
        for title, markers in expected.items():
            matching = [card for card in CARDS if f"<h3>{title}</h3>" in card]
            self.assertEqual(len(matching), 1, title)
            link = re.search(r'<a href="([^"]+)"', matching[0]).group(1)
            topic = parse_qs(urlsplit(link).query)["topic"][0].lower()
            self.assertIn(title.lower(), topic)
            for marker in markers:
                self.assertIn(marker, ASSISTANT)
            self.assertIn(markers[3], VISUAL_CSS)

    def test_yoruba_diagram_shows_full_alphabet_and_tone_contrasts(self):
        for marker in (
            "STANDARD 25-LETTER ALPHABET",
            "A   B   D   E   Ẹ",
            "F   G   GB   H   I",
            "SEVEN ORAL VOWELS",
            "ọkọ",
            "ọkọ́",
            "ọkọ̀",
            "ọ̀kọ̀",
            "husband",
            "vehicle",
            "spear",
            "GB is one consonant digraph",
        ):
            self.assertIn(marker, ASSISTANT)

    def test_igbo_diagram_labels_all_digraphs_and_distinguishes_diacritics(self):
        for marker in (
            "Standard 36-letter alphabet",
            "CH · GB · GH · GW · KP · KW · NW · NY · SH",
            "UNDERDOTTED VOWELS: Ị · Ọ · Ụ",
            "Ṅ has a DOT ABOVE the N",
            "I ≈ “ee” in see · Ị ≈ “i” in sit",
            "Ụtụtụ ọma",
        ):
            self.assertIn(marker, ASSISTANT)

    def test_markdown_renderer_handles_entities_quotes_and_display_math(self):
        for marker in (
            "function decodeMarkdownEntities",
            "amp: '&'",
            "lt: '<'",
            "gt: '>'",
            "math-display",
            "document.createElement('blockquote')",
            "formatMath(expressionParts.join(' '))",
        ):
            self.assertIn(marker, ASSISTANT)

    def test_math_formatter_supports_common_scientific_symbols(self):
        for marker in (r"\\div", r"\\pm", r"\\neq", r"\\infty", r"\\sum", r"\\int"):
            self.assertIn(marker, ASSISTANT)

    def test_learning_hub_assets_exist(self):
        for asset in ("css/learning-visuals.css", "css/learning-hub.css", "index.html", "js/assistant.js"):
            self.assertTrue((ROOT / asset).is_file(), asset)


if __name__ == "__main__":
    unittest.main()

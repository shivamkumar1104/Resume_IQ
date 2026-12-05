import unittest

from app.services.ingester import extract_text


class PlainTextIngestionTests(unittest.TestCase):
    def test_extracts_utf8_text_and_strips_bom(self):
        resume = "\ufeffSenior engineer with React and Python experience."

        self.assertEqual(extract_text(resume.encode("utf-8"), "resume.txt"), resume.lstrip("\ufeff"))

    def test_rejects_non_utf8_text(self):
        with self.assertRaisesRegex(ValueError, "UTF-8"):
            extract_text(b"\xff\xfe", "resume.txt")

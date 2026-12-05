import unittest

from app.services.semantic_engine import SemanticEngine


class SemanticEngineTests(unittest.TestCase):
    def test_identical_text_has_full_similarity_without_model_download(self):
        engine = SemanticEngine()

        self.assertEqual(
            engine.compute_similarity(
                "Python and distributed systems experience",
                "Python and distributed systems experience",
            ),
            100.0,
        )

    def test_empty_input_has_zero_similarity(self):
        self.assertEqual(SemanticEngine().compute_similarity("", "job description"), 0.0)

    def test_stopword_only_inputs_do_not_crash(self):
        self.assertEqual(
            SemanticEngine().compute_similarity("and the", "with that"),
            0.0,
        )

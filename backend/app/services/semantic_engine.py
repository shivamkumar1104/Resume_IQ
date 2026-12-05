"""Lightweight TF-IDF similarity calculation engine."""

import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.exceptions import UndefinedMetricWarning
import warnings


class SemanticEngine:
    """Computes lexical similarity with scikit-learn TF-IDF."""

    def compute_similarity(self, resume_text: str, jd_text: str) -> float:
        """
        Calculate similarity between resume and job description.
        Returns percentage float between 0.0 and 100.0.
        """
        if not resume_text.strip() or not jd_text.strip():
            return 0.0

        vectorizer = TfidfVectorizer(stop_words="english", ngram_range=(1, 2))
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore", UndefinedMetricWarning)
                tfidf_matrix = vectorizer.fit_transform([resume_text, jd_text])
        except ValueError:
            return 0.0
        sim = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
        return round(float(np.clip(sim, 0.0, 1.0)) * 100, 2)

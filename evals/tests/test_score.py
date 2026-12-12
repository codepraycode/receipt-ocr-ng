"""The spec for score.py. Make these pass, in order. Each class is one function."""

import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from score import (  # noqa: E402
    CORRECT,
    CORRECT_NULL,
    HALLUCINATED,
    MISSED,
    WRONG,
    compare_field,
    critical_fields_correct,
    fuzzy_match,
    load_predictions,
    percentile,
    same_moment,
    score_run,
    wilson_interval,
)


class TestCompareFieldNulls(unittest.TestCase):
    """The four null cases decide the outcome before any comparison."""

    def test_both_null(self):
        self.assertEqual(compare_field("reference", None, None), CORRECT_NULL)

    def test_invented_value_is_hallucinated(self):
        self.assertEqual(compare_field("reference", None, "ABC123"), HALLUCINATED)

    def test_missing_value_is_missed(self):
        self.assertEqual(compare_field("reference", "ABC123", None), MISSED)

    def test_blank_string_counts_as_null(self):
        self.assertEqual(compare_field("narration", None, "   "), CORRECT_NULL)
        self.assertEqual(compare_field("narration", "rent", ""), MISSED)
        self.assertEqual(compare_field("narration", "", "rent"), HALLUCINATED)

    def test_zero_is_a_value_not_null(self):
        self.assertEqual(compare_field("fee", 0, 0), CORRECT)
        self.assertEqual(compare_field("fee", 0, None), MISSED)


class TestCompareFieldRules(unittest.TestCase):
    def test_enum_ignores_case_and_edges(self):
        self.assertEqual(compare_field("status", "successful", " Successful "), CORRECT)
        self.assertEqual(compare_field("status", "successful", "failed"), WRONG)
        self.assertEqual(compare_field("platform", "opay", "OPay"), CORRECT)

    def test_money_within_a_kobo(self):
        self.assertEqual(compare_field("amount", 5000.0, 5000.0), CORRECT)
        self.assertEqual(compare_field("amount", 5000.0, 5000.004), CORRECT)
        self.assertEqual(compare_field("amount", 5000.0, 5000.01), CORRECT)  # boundary is inclusive
        self.assertEqual(compare_field("amount", 5000.0, 5000.02), WRONG)
        self.assertEqual(compare_field("amount", 5000, 500), WRONG)

    def test_money_accepts_numeric_strings_and_survives_garbage(self):
        self.assertEqual(compare_field("amount", 5000.0, "5000"), CORRECT)
        self.assertEqual(compare_field("fee", 10.0, "abc"), WRONG)

    def test_ids_ignore_spaces_and_dashes_but_not_case_or_digits(self):
        self.assertEqual(compare_field("recipient_account", "0123456789", "012 345-6789"), CORRECT)
        self.assertEqual(compare_field("recipient_account", "0123456789", "0123456788"), WRONG)
        self.assertEqual(compare_field("reference", "AbC-123", "abc123"), WRONG)  # case matters for ids
        self.assertEqual(compare_field("recipient_account", "0123******", "0123******"), CORRECT)  # masked, as shown

    def test_text_ignores_case_and_whitespace_runs(self):
        self.assertEqual(compare_field("recipient_name", "JOHN  SMITH", "john smith"), CORRECT)
        self.assertEqual(compare_field("recipient_name", "JOHN SMITH", "JOHN SMYTH"), WRONG)  # exact here, fuzzy is separate
        self.assertEqual(compare_field("recipient_bank", "Guaranty Trust Bank", " guaranty trust bank"), CORRECT)

    def test_date_is_exact_text_after_whitespace(self):
        self.assertEqual(compare_field("transaction_date", "15/06/2026  08:01", "15/06/2026 08:01"), CORRECT)
        self.assertEqual(compare_field("transaction_date", "15/06/2026 08:01", "2026-06-15 08:01"), WRONG)  # same moment, different text

    def test_unscored_fields_raise(self):
        with self.assertRaises(ValueError):
            compare_field("currency", "NGN", "NGN")
        with self.assertRaises(ValueError):
            compare_field("no_such_field", "a", "a")


class TestFuzzyMatch(unittest.TestCase):
    def test_case_and_spacing_do_not_matter(self):
        self.assertTrue(fuzzy_match("JOHN SMITH", "john  smith"))

    def test_one_letter_off_passes_at_the_default_threshold(self):
        self.assertTrue(fuzzy_match("JOHN SMITH", "JOHN SMYTH"))  # ratio 0.9, inclusive

    def test_different_names_fail(self):
        self.assertFalse(fuzzy_match("JOHN SMITH", "JANE DOE"))

    def test_threshold_is_adjustable_and_none_is_false(self):
        self.assertFalse(fuzzy_match("JOHN SMITH", "JOHN SMYTH", threshold=0.95))
        self.assertFalse(fuzzy_match(None, "JOHN"))
        self.assertFalse(fuzzy_match("JOHN", None))


class TestSameMoment(unittest.TestCase):
    def test_different_formats_same_moment(self):
        self.assertTrue(same_moment("2026-06-15 08:01", "15/06/2026 08:01"))
        self.assertTrue(same_moment("2026-06-15T08:01:00", "2026-06-15 08:01:00"))
        self.assertTrue(same_moment("2026-06-15", "15/06/2026"))

    def test_slashes_are_day_first(self):
        self.assertTrue(same_moment("2026-06-05", "05/06/2026"))  # 5 June, not 6 May
        self.assertFalse(same_moment("2026-05-06", "05/06/2026"))

    def test_different_moments(self):
        self.assertFalse(same_moment("2026-06-15 08:01", "2026-06-15 08:02"))

    def test_date_only_is_midnight(self):
        self.assertFalse(same_moment("2026-06-15", "2026-06-15 08:01"))

    def test_unparseable_is_false_even_when_identical(self):
        self.assertFalse(same_moment("yesterday", "yesterday"))
        self.assertFalse(same_moment("2026-06-15", "not a date"))


class TestCriticalFields(unittest.TestCase):
    EXPECTED = {
        "amount": 5000.0,
        "reference": "REF-1",
        "recipient_account": "0123456789",
        "status": "successful",
        "transaction_date": "2026-06-15 08:01",
        "narration": "rent",
    }

    def test_all_five_right(self):
        self.assertTrue(critical_fields_correct(self.EXPECTED, dict(self.EXPECTED)))

    def test_other_fields_do_not_matter(self):
        predicted = dict(self.EXPECTED, narration="something else", fee=99)
        self.assertTrue(critical_fields_correct(self.EXPECTED, predicted))

    def test_one_wrong_critical_field_fails(self):
        self.assertFalse(critical_fields_correct(self.EXPECTED, dict(self.EXPECTED, amount=5001.0)))

    def test_a_missed_critical_field_fails(self):
        self.assertFalse(critical_fields_correct(self.EXPECTED, dict(self.EXPECTED, reference=None)))

    def test_a_hallucinated_critical_field_fails(self):
        expected = dict(self.EXPECTED, reference=None)  # reference not on this receipt
        self.assertFalse(critical_fields_correct(expected, dict(self.EXPECTED)))

    def test_correct_null_counts_as_right(self):
        expected = dict(self.EXPECTED, reference=None)
        self.assertTrue(critical_fields_correct(expected, dict(expected)))

    def test_no_prediction_is_not_correct(self):
        self.assertFalse(critical_fields_correct(self.EXPECTED, None))

    def test_a_field_absent_from_predicted_is_treated_as_null(self):
        predicted = {k: v for k, v in self.EXPECTED.items() if k != "reference"}
        self.assertFalse(critical_fields_correct(self.EXPECTED, predicted))


class TestWilsonInterval(unittest.TestCase):
    def test_known_values(self):
        lo, hi = wilson_interval(9, 10)
        self.assertAlmostEqual(lo, 0.5958, places=3)
        self.assertAlmostEqual(hi, 0.9821, places=3)
        lo, hi = wilson_interval(50, 100)
        self.assertAlmostEqual(lo, 0.4038, places=3)
        self.assertAlmostEqual(hi, 0.5962, places=3)

    def test_edges_stay_inside_zero_and_one(self):
        lo, hi = wilson_interval(0, 10)
        self.assertEqual(lo, 0.0)
        self.assertAlmostEqual(hi, 0.2775, places=3)
        lo, hi = wilson_interval(10, 10)
        self.assertAlmostEqual(lo, 0.7225, places=3)
        self.assertEqual(hi, 1.0)

    def test_no_data_means_no_knowledge(self):
        self.assertEqual(wilson_interval(0, 0), (0.0, 1.0))

    def test_more_data_narrows_the_interval(self):
        small = wilson_interval(9, 10)
        large = wilson_interval(90, 100)
        self.assertLess(large[1] - large[0], small[1] - small[0])


class TestPercentile(unittest.TestCase):
    def test_nearest_rank(self):
        self.assertEqual(percentile(list(range(1, 101)), 95), 95)
        self.assertEqual(percentile(list(range(1, 101)), 50), 50)
        self.assertEqual(percentile([1, 2, 3, 4], 50), 2)

    def test_order_of_input_does_not_matter(self):
        self.assertEqual(percentile([9, 1, 5, 3, 7], 100), 9)
        self.assertEqual(percentile([9, 1, 5, 3, 7], 0.0001), 1)

    def test_single_value_and_empty(self):
        self.assertEqual(percentile([5], 95), 5)
        with self.assertRaises(ValueError):
            percentile([], 50)


class TestLoadPredictions(unittest.TestCase):
    def test_last_line_per_id_wins_and_blanks_are_ignored(self):
        lines = [
            {"id": "r-001", "errorType": "api"},
            {"id": "r-002", "errorType": "none"},
            {"id": "r-001", "errorType": "none"},
        ]
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, "predictions.jsonl")
            with open(path, "w") as f:
                f.write(json.dumps(lines[0]) + "\n\n" + json.dumps(lines[1]) + "\n" + json.dumps(lines[2]) + "\n\n")
            got = load_predictions(path)
        self.assertEqual(set(got), {"r-001", "r-002"})
        self.assertEqual(got["r-001"]["errorType"], "none")


def _expected(**over):
    base = {
        "amount": 100.0, "reference": "REF-1", "recipient_account": "0123456789",
        "status": "successful", "transaction_date": "2026-06-15 08:01",
        "narration": None, "platform": "opay",
    }
    base.update(over)
    return base


def _label(bank, **over):
    return {"tags": {"bank": bank}, "expected": _expected(**over)}


def _pred(transaction=None, error_type="none"):
    return {"errorType": error_type, "transaction": transaction}


class TestScoreRun(unittest.TestCase):
    """The capstone. Four receipts, four different fates."""

    def setUp(self):
        self.labels = {
            "r-001": _label("opay"),
            "r-002": _label("opay"),
            "r-003": _label("kuda"),
            "r-004": _label("kuda"),
            "r-005": _label(None),
            "r-006": _label("opay"),
        }
        self.predictions = {
            "r-001": _pred(_expected()),  # all right
            "r-002": _pred(_expected(amount=999.0, narration="invented")),  # wrong amount, hallucinated narration
            "r-003": _pred(None, "parse"),  # model failure
            "r-004": _pred(None, "api"),  # infrastructure: ignore
            "r-005": _pred(_expected()),  # all right, bank unknown
            # r-006: never run
        }
        self.result = score_run(self.labels, self.predictions)

    def test_counts_exclude_api_failures_and_unrun(self):
        self.assertEqual(self.result["n"], 4)  # r-001, r-002, r-003, r-005
        self.assertEqual(self.result["api_failures"], ["r-004"])
        self.assertEqual(self.result["not_run"], ["r-006"])

    def test_headline(self):
        h = self.result["headline"]
        self.assertEqual((h["correct"], h["n"]), (2, 4))  # r-001 and r-005
        self.assertEqual(h["ci"], wilson_interval(2, 4))

    def test_model_failures_are_counted_not_hidden(self):
        self.assertEqual(self.result["model_failures"], {"parse": 1, "empty": 0})

    def test_per_field_uses_only_parsed_receipts(self):
        pf = self.result["per_field"]
        self.assertEqual(pf["amount"], {CORRECT: 2, WRONG: 1})  # r-001, r-005 right; r-002 wrong; r-003 has nothing to compare
        self.assertEqual(pf["narration"], {CORRECT_NULL: 2, HALLUCINATED: 1})
        self.assertEqual(pf["status"], {CORRECT: 3})
        self.assertNotIn("currency", pf)

    def test_by_bank(self):
        bb = self.result["by_bank"]
        self.assertEqual(bb["opay"], {"correct": 1, "n": 2})  # r-001 right, r-002 wrong
        self.assertEqual(bb["kuda"], {"correct": 0, "n": 1})  # r-003 parse failure; r-004 excluded
        self.assertEqual(bb["unknown"], {"correct": 1, "n": 1})

    def test_empty_run(self):
        r = score_run({}, {})
        self.assertEqual(r["n"], 0)
        self.assertEqual(r["headline"], {"correct": 0, "n": 0, "ci": (0.0, 1.0)})


if __name__ == "__main__":
    unittest.main()

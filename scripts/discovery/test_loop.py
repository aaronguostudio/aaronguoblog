import unittest

from run import compare, previous_complete


def stage(issues=(), state="pass", metrics=None):
    return {"state": state, "metrics": metrics or {}, "issues": [
        {"id": code, "path": path, "detail": "Observed", "action": "Repair"} for code, path in issues
    ]}


def record(run_id, suite, stages):
    return {"id": run_id, "suite": suite, "stages": stages}


class ComparisonTest(unittest.TestCase):
    def test_unavailable_stage_cannot_resolve_a_finding(self):
        earlier = {"http": stage([("title", "/about")], "findings"), "browser": stage([("rank", "/zh")], "findings")}
        now = {"http": stage(), "browser": stage([], "incomplete")}
        change = compare(earlier, now)
        self.assertEqual([(x["id"], x["path"]) for x in change["resolved"]], [("title", "/about")])
        self.assertEqual(change["uncompared"], ["browser"])

    def test_complete_compatible_baseline_survives_partial_and_changed_suite(self):
        previous = record("01", "old", {"http": stage()})
        baseline = record("02", "new", {"http": stage([("canonical", "/zh")], "findings")})
        partial = record("03", "new", {"http": stage([], "incomplete")})
        self.assertEqual(previous_complete([previous, baseline, partial], "new"), baseline)
        self.assertIsNone(previous_complete([previous], "other"))

    def test_missing_tools_blocks_comparison_even_when_a_real_finding_was_recorded(self):
        old = stage([("rank", "/about")], "findings")
        blocked = {**stage([("tools-registered", "/")], "findings"), "coverageComplete": False}
        self.assertEqual(compare({"browser": old}, {"browser": blocked})["resolved"], [])
        self.assertIsNone(previous_complete([record("02", "suite", {"browser": blocked})], "suite"))

    def test_issue_is_scoped_to_page_and_stage(self):
        change = compare({"http": stage([("title", "/en")])}, {"http": stage([("title", "/zh")])})
        self.assertEqual(change["added"][0]["path"], "/zh")
        self.assertEqual(change["resolved"][0]["path"], "/en")


if __name__ == "__main__":
    unittest.main()

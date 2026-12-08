import io
import unittest

from bing import cited_pages


class CitationImportTest(unittest.TestCase):
    def test_page_counts_and_unicode_are_preserved(self):
        csv = io.StringIO('Page URL,Total citations\nhttps://www.aaronguo.com/zh/blogs/文章,"1,055"\nhttps://aaronguo.com/learn/a,0\n')
        rows = cited_pages(csv)
        self.assertEqual(rows, [{"path": "/zh/blogs/文章", "citations": 1055}, {"path": "/learn/a", "citations": 0}])

    def test_duplicate_path_or_foreign_property_cannot_be_counted(self):
        for second in ("https://elsewhere.test/a", "https://aaronguo.com/a"):
            with self.assertRaises(ValueError):
                cited_pages(io.StringIO("URL,Citations\nhttps://www.aaronguo.com/a,2\n" + second + ",3\n"))

    def test_missing_export_does_not_count_as_zero(self):
        with self.assertRaises(ValueError):
            cited_pages(io.StringIO("URL,Citations\n"))

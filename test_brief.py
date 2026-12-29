import datetime as dt
import json
import os
import tempfile
import unittest
from unittest.mock import patch

from scrapling import Selector
import brief

FORM = dict(name="Local Test",company="Private Example",email="visitor@example.org",
            competitor="example.com",consent=True)


class BriefTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        env = patch.dict(os.environ, {"BRIEF_DIR":tmp.name,"BRAVE_SEARCH_API_KEY":"","DEEPSEEK_API_KEY":"test"})
        env.start()
        self.addCleanup(env.stop)
        self.db = brief.database()
        self.addCleanup(self.db.close)

    def test_input(self):
        for change in [dict(email="nope"),dict(consent=False),dict(competitor="127.0.0.1"),
                       dict(competitor="example.com/?q=foo"),dict(competitor="user@example.com")]:
            with self.assertRaises(ValueError):
                brief.run(FORM | change,self.db)
        self.assertEqual(self.db.execute("SELECT count(*) FROM requests").fetchone()[0],0)

    def test_dates(self):
        self.assertIsNone(brief.dated(brief.TODAY.isoformat()))
        self.assertIsNone(brief.dated((brief.START-dt.timedelta(days=1)).isoformat()))
        self.assertIsNone(brief.dated(None))
        self.assertEqual(brief.dated(str(brief.START)),str(brief.START))

    def test_scrapling(self):
        xml = f'<?xml version="1.0" encoding="UTF-8"?><rss><item><title>Test</title><link>https://example.com/first</link><pubDate>{brief.START}</pubDate></item></rss>'
        results = list(brief.site_items(Selector(xml.encode()),"https://example.com/","example.com"))
        self.assertEqual(results[0]["text"],"Test")
        self.assertFalse(brief.allowed("https://example.com.evil.test/","example.com"))

    def test_private_ip(self):
        with patch("socket.getaddrinfo",return_value=[(0,0,0,0,("127.0.0.1",443))]):
            with self.assertRaises(ValueError):
                brief.download("https://example.org")

    def test_privacy_and_limit(self):
        sources = [{"url":"https://example.com/news","kind":"Website","date":str(brief.START),"text":"Launch"}]
        answer = {"updates":[{"role":"Website","source":0,"text":"Launch"},
                             {"role":"CEO","source":0,"text":"Unsubstantiated"}]}
        with patch.object(brief,"website",return_value=sources), patch.object(brief,"api",
                return_value={"choices":[{"message":{"content":json.dumps(answer)}}]}) as api:
            for _ in range(5):
                result = brief.run(FORM,self.db)
                self.assertEqual(result["updates"],sources)
            self.assertEqual(brief.run(FORM,self.db)["status"],429)
            self.assertEqual(api.call_count,5)
            for field in ("name","email","company"):
                self.assertNotIn(FORM[field],str(api.call_args))
            self.assertEqual(self.db.execute("SELECT count(*) FROM requests").fetchone()[0],5)
            self.assertFalse(brief.reserve(self.db,"deepseek",5))

    def test_no_evidence(self):
        with patch.object(brief,"website",return_value=[]),patch.object(brief,"api") as api:
            result = brief.run(FORM,self.db)
            self.assertEqual(result["updates"],[])
            api.assert_not_called()

    def test_search_coverage(self):
        rows = [
            {"url":"https://www.linkedin.com/posts/example-launch","page_age":str(brief.START),
             "title":"Example release","description":"Product news"},
            {"url":"https://www.linkedin.com/posts/example-old","page_age":"2021-05-21",
             "title":"Example old post"},
            {"url":"https://www.linkedin.com/posts/example-undated","title":"Example no date"},
        ]
        with patch.object(brief,"api",return_value={"web":{"results":rows}}),patch("time.sleep"):
            found = brief.search("example.com")
            self.assertEqual(len(found),1)
            self.assertEqual(found[0]["kind"],"LinkedIn")
        with patch.dict(os.environ, {"BRAVE_SEARCH_API_KEY":"test","DEEPSEEK_API_KEY":""}), \
                patch.object(brief,"search",return_value=found),patch.object(brief,"website",return_value=[]):
            self.assertEqual(brief.run(FORM,self.db)["updates"],[])

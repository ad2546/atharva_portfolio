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
        env = patch.dict(os.environ, {"BRIEF_DIR":tmp.name,"RESEND_API_KEY":"","DEEPSEEK_API_KEY":"test"})
        env.start()
        self.addCleanup(env.stop)
        discovery = patch.object(brief,"discover",return_value={"people":[],"pages":[]})
        discovery.start()
        self.addCleanup(discovery.stop)
        self.original_index = brief.indexed
        index = patch.object(brief,"indexed",return_value=[])
        index.start()
        self.addCleanup(index.stop)
        delay = patch("time.sleep")
        delay.start()
        self.addCleanup(delay.stop)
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
        millis = int(dt.datetime.combine(brief.START,dt.time(),dt.UTC).timestamp()*1000)
        li = f"https://www.linkedin.com/posts/example-activity-{millis << 22}-xx"
        tweet = f"https://x.com/example/status/{(millis-1288834974657)<<22}"
        rows = [(li,"Example release"),(tweet,"Example product"),(li+"extra","Unrelated"),
                ("https://x.com/example/status/111111111111111111","Example old")]
        with patch.object(brief,"indexed",return_value=rows):
            found = brief.search("example.com",{"people":[]},[])
            self.assertEqual({row["kind"] for row in found},{"LinkedIn","X"})
            self.assertEqual(len(found),2)

    def test_email_copy(self):
        with patch.dict(os.environ,{"RESEND_API_KEY":"test","BRIEF_FROM":"sender@example.org"}), patch.object(
                brief,"api",return_value={"id":"accepted"}) as send, patch.object(brief,"website",return_value=[]):
            result=brief.run(FORM,self.db)
            payload=send.call_args.args[2]
            self.assertEqual(payload["to"],[FORM["email"]])
            self.assertEqual(len(payload["bcc"]),1)
            self.assertNotIn(FORM["company"],payload["text"])
            self.assertIn("accepted",result["notes"][-1])

    def test_discovery_dates_people_and_profile_links(self):
        from discovery import discover
        from types import SimpleNamespace
        fixtures = {
            'https://example.com/': '<meta property="og:site_name" content="Blue"><a href="/team">Team</a>',
            'https://example.com/team': '<div><h3>Robin Green</h3><p>CEO</p><a href="https://www.linkedin.com/in/robingreen">Bio</a><a href="https://x.com/robingreen">Posts</a></div>',
            'https://example.com/sitemap.xml': '<urlset><url><loc>https://example.com/news</loc><lastmod>2023-06-01</lastmod></url><url><loc>https://other.example/news</loc><lastmod>2024-10-31</lastmod></url></urlset>',
            'https://example.com/news':'<h1>News</h1>',
        }
        site = SimpleNamespace(policies={},read=lambda url:(Selector(fixtures[url]),url) if url in fixtures else None)
        result=discover('example.com',site,brief.allowed,brief.TODAY,lambda stage:None)
        self.assertEqual(result['name'],'Blue')
        self.assertEqual(len(result['pages']),1)
        self.assertEqual(result['pages'][0]['modified'],'2023-06-01')
        self.assertFalse(result['pages'][0]['published'])
        self.assertEqual(set(result['people'][0]['profiles']),{'LinkedIn','X'})

    def test_index_rss(self):
        rss = '<rss><channel><item><title>Example</title><link>https://x.com/example/status/123?ref=r</link><description>Update</description></item></channel></rss>'
        with patch.object(brief,"download",return_value=(200,rss,"")):
            self.assertEqual(list(self.original_index("example")),[("https://x.com/example/status/123","Example Update")])

    def test_global_limit_across_connections(self):
        with patch.object(brief,"website",return_value=[]):
            for n in range(5):
                brief.run(FORM | {"email":f"visitor{n}@example.org"},self.db)
            other = brief.database()
            self.addCleanup(other.close)
            self.assertEqual(brief.run(FORM | {"competitor":"other.org"},other)["status"],429)

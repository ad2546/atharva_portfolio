"""Public company evidence, parsed with Scrapling. No model-generated URLs."""
import datetime as dt
import json
import re
import subprocess
from urllib.parse import urljoin, urlsplit

NETWORKS = {"www.linkedin.com":"LinkedIn","linkedin.com":"LinkedIn",
            "twitter.com":"X","www.twitter.com":"X","x.com":"X","www.x.com":"X"}
ROLE = r"(?:co[- ]founder(?: and| &)? )?(?:CEO|CTO|CPO|Chief Executive Officer|Chief Technology Officer|Chief Product Officer|Head of Product|VP of Product|Founder|Co-founder)"
NAME = r"[A-Z][\w’'-]+(?: [A-Z][\w’'-]+){1,3}"


def social(url):
    try:
        parts = urlsplit(url)
        network = NETWORKS.get(parts.netloc)
        path = parts.path.rstrip("/")
        if parts.scheme != 'https' or not network:
            return None
        if network == "LinkedIn" and re.fullmatch(r"/(?:company|in)/[\w.-]+", path):
            return network
        if network == "X" and re.fullmatch(r"/\w{1,15}", path) and path not in (
                "/share","/intent","/home","/search","/i","/login","/explore"):
            return network
    except ValueError:
        pass
    return None


def objects(page):
    for code in page.css('script[type="application/ld+json"]::text').getall()[:15]:
        try:
            data = json.loads(code)
        except (subprocess.SubprocessError, ValueError, RecursionError):
            continue
        pending = data if isinstance(data,list) else [data]
        for item in pending:
            if isinstance(item,dict):
                yield item
                for field in ("@graph","founder","employee","author"):
                    linked = item.get(field)
                    if isinstance(linked,dict):
                        pending.append(linked)
                    elif isinstance(linked,list):
                        pending.extend(linked)


def get_date(value):
    try:
        return dt.date.fromisoformat(str(value)[:10]).isoformat()
    except ValueError:
        return ""


def read_map(page, domain, allowed, today):
    pages, children = [], []
    for entry in page.css("url, sitemap")[:3000]:
        loc = (entry.css("loc::text").get() or "").strip()
        if not allowed(loc,domain):
            continue
        if entry.tag == "sitemap":
            children.append(loc)
            continue
        date = get_date(entry.css("lastmod::text").get())
        if date and date <= str(today):
            pages.append({"url":loc,"modified":date})
    return pages,children


def discover(domain, site, allowed, today, emit):
    result = {"name":domain,"description":"","profiles":{},"people":[],
              "pages":[],"sitemaps":[],"links":[]}
    if domain.split('.')[-2] in ('linkedin','twitter') or domain == 'x.com':
        return result
    def fetch(url):
        try:
            return site.read(url)
        except (subprocess.SubprocessError, ValueError, OSError, RuntimeError, TypeError, ArithmeticError):
            return None

    def person(name, role, source, links, date):
        if not isinstance(name,str) or not re.fullmatch(NAME,name.strip()):
            return
        if name.startswith(('The ','Our ','About ','Meet ')):
            return
        if not isinstance(role,str):
            role = ''
        profiles = {social(link):link for link in links if isinstance(link,str) and social(link)
                    and '/company/' not in link}
        key = name.strip().casefold()
        prior = next((p for p in result["people"] if p["name"].casefold()==key),None)
        if prior:
            prior["profiles"].update(profiles)
        elif len(result["people"]) < 12:
            result["people"].append(dict(name=name.strip(),role=role[:100] or "Contributor",
                                         url=source,profiles=profiles,date=date))

    def inspect(page,url,company_page=False):
        metadata = list(objects(page))
        published = next((get_date(o['datePublished']) for o in metadata if o.get('datePublished')), '')
        if company_page:
            desc = page.css('meta[name="description"]::attr(content)').get()
            result['description'] = result['description'] or (desc or '')[:350]
            name = page.css('meta[property="og:site_name"]::attr(content)').get()
            if name and result['name']==domain:
                result['name']=name[:80]
        for obj in metadata:
            same = obj.get('sameAs') or []
            links = same if isinstance(same,list) else [same]
            if obj.get('@type') == 'Organization' and company_page:
                if isinstance(obj.get('name'),str) and result['name']==domain:
                    result['name']=obj['name'][:80]
                for link in links:
                    if isinstance(link,str) and social(link):
                        result['profiles'][social(link)]=link
            if obj.get('@type') == 'Person':
                person(obj.get('name'),obj.get('jobTitle'),url,links,published)
        for a in page.css('a[href]')[:500]:
            href = a.attrib['href']
            if ("/status/" in href or "/posts/" in href or "/feed/update/" in href) and len(result.setdefault("mentions",[]))<60:
                result["mentions"].append((href.split("?")[0],a.get_all_text(separator=" ",strip=True)[:300]))
            net = social(href)
            if not net:
                continue
            if '/company/' in href or (net == 'X' and a.xpath('ancestor::footer')):
                if company_page:
                    result['profiles'].setdefault(net,href)
                continue
            for parent in a.xpath('ancestor::*[self::div or self::li or self::article]')[-4:][::-1]:
                text=parent.get_all_text(separator=' ',strip=True)
                match=re.search(ROLE,text,re.I)
                name=parent.css('h2::text,h3::text,h4::text,strong::text').get()
                if name and match and len(text)<340 and len(parent.css('a[href*="linkedin.com/in/"]'))<=1:
                    person(name,match.group(),url,[href],published)
                    break
        for el in page.css('p,li')[:240]:
            text=el.get_all_text(separator=' ',strip=True)
            for match in re.finditer(r'\b('+NAME+r')\s*,\s*('+ROLE+r')\b',text):
                suffix = text[match.end():match.end()+70]
                if re.match(r'\s+(of|at)\s+',suffix) and result['name'].lower() not in suffix.lower():
                    continue
                if company_page or result['name'].lower() in suffix.lower():
                    person(match[1],match[2],url,[],published)
        return published

    emit("Identifying the company")
    home = fetch('https://'+domain+'/') or fetch('https://www.'+domain+'/')
    if not home:
        return result
    page,root = home
    result["home"]=root
    inspect(page,root,True)
    links = [urljoin(root,a) for a in page.css('a::attr(href)').getall() if a]
    links = list(dict.fromkeys(a for a in links if allowed(a,domain)))
    result["links"] = [a for a in links if re.search('/(news|press|blog|resources|updates)/',a)][:8]
    emit("Reading sitemap and page dates")
    maps = list(dict.fromkeys([m for policy in site.policies.values() for m in (policy.site_maps() or [])
                                if allowed(m,domain)] + [urljoin(root,'/sitemap.xml')]))
    rows = {}
    for address in maps:
        if len(result['sitemaps'])>=3 or maps.index(address)>=5:
            break
        saved=fetch(address)
        if not saved:
            continue
        entries,children=read_map(saved[0],domain,allowed,today)
        if entries or children:
            result['sitemaps'].append(address)
        maps.extend(c for c in children if c not in maps)
        for entry in entries:
            rows[entry['url']]=entry
    newest=sorted(rows.values(),key=lambda row:row['modified'],reverse=True)
    result['pages']=newest[:8]
    emit("Checking people and public profiles")
    staff=[a for a in links+list(rows) if re.search(r'/(about(-us)?|team|leadership|our-team|company)/?$',a)]
    history=[a for a in rows if re.search(r'/(company-launch|founders?|series-[ab]|our-story|meet-the-team)',a)]
    for a in list(dict.fromkeys(staff))[:2]+history[:2]:
        saved=fetch(a)
        if saved:
            inspect(*saved,company_page=a in staff)
    emit("Checking the latest articles")
    for idx,row in enumerate(result['pages']):
        path=urlsplit(row['url']).path
        row['title']=path.rstrip('/').split('/')[-1].replace('-',' ').capitalize() or result['name']
        if idx>=4:
            continue
        saved=fetch(row['url'])
        if not saved:
            continue
        doc,source=saved
        row['published']=inspect(doc,source)
        row['title']=(doc.css('h1::text,meta[property="og:title"]::attr(content),title::text').get() or row['title'])[:170]
        row['description']=(doc.css('meta[name="description"]::attr(content)').get() or '')[:350]
    return result

"""Shared helpers for the bimdocs content scripts (build-index, validate-content).

The site is plain HTML in docs/. These helpers read the built pages directly, so the
index and the checks always describe what a reader actually gets. Standard library only.
"""
import html
import json
import os
import re
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(ROOT, 'docs')
DATA = os.path.join(ROOT, 'data')

# The layered card format, in reading order. Required sections must all be present;
# optional ones may appear, but only in this order.
CARD_ORDER = ['plain', 'tech', 'formula', 'example', 'calc', 'mistakes', 'selfcheck', 'check', 'codes', 'refs']
CARD_REQUIRED = ['plain', 'tech', 'example', 'mistakes', 'selfcheck', 'refs']
SECTION_NAMES = {
    'plain': 'Simple terms', 'tech': 'Technical layer', 'formula': 'The formula',
    'example': 'Worked example', 'calc': 'Try it yourself', 'mistakes': 'Common mistakes',
    'selfcheck': 'Check yourself', 'check': 'Check before you use it', 'codes': 'Codes',
    'refs': 'References',
}
CHECK_BADGE = '<span class="chk">Check</span>'

MONTHS = {m: i for i, m in enumerate(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], 1)}


def read(path):
    with open(path, encoding='utf-8') as f:
        return f.read()


def rel(path):
    """Path relative to docs/, with forward slashes."""
    return os.path.relpath(path, DOCS).replace(os.sep, '/')


def url_of(path):
    """Site address of a page, relative to the site root (as the search index writes it)."""
    r = rel(path)
    return r[:-len('index.html')] if r.endswith('index.html') else r


def text(fragment):
    t = re.sub(r'<svg.*?</svg>', ' ', fragment, flags=re.S)
    t = re.sub(r'<[^>]+>', ' ', t)
    return re.sub(r'\s+', ' ', html.unescape(t)).strip()


def h1(page):
    m = re.search(r'<h1[^>]*>(.*?)</h1>', page, re.S)
    return text(m.group(1)) if m else ''


def last_checked(page):
    """'Last checked 13 Dec 2026' -> '2026-12-13', or None."""
    m = re.search(r'Last checked (\d{1,2}) ([A-Z][a-z]{2}) (\d{4})', page)
    if not m or m.group(2) not in MONTHS:
        return None
    return '%s-%02d-%02d' % (m.group(3), MONTHS[m.group(2)], int(m.group(1)))


def valid_date(iso):
    try:
        datetime.strptime(iso, '%Y-%m-%d')
        return True
    except (TypeError, ValueError):
        return False


def main_part(page):
    m = re.search(r'<main\b.*?</main>', page, re.S)
    return m.group(0) if m else page


def card_pages():
    """Every card page: docs/learn/<course>/<series>/<card>/index.html that holds a card article."""
    out = []
    learn = os.path.join(DOCS, 'learn')
    for course in sorted(os.listdir(learn)):
        cdir = os.path.join(learn, course)
        if not os.path.isdir(cdir):
            continue
        for series in sorted(os.listdir(cdir)):
            sdir = os.path.join(cdir, series)
            if not os.path.isdir(sdir):
                continue
            for card in sorted(os.listdir(sdir)):
                p = os.path.join(sdir, card, 'index.html')
                if os.path.isfile(p):
                    out.append(p)
    return out


def card_info(path, page=None):
    page = page if page is not None else read(path)
    m = re.search(r'<article class="art[^"]*" data-card="([^"]+)"', page)
    if not m:
        return None
    art = re.search(r'<article\b.*?</article>', page, re.S)
    art = art.group(0) if art else page
    parts = url_of(path).strip('/').split('/')
    meta = re.search(r'<div class="meta">(.*?)</div>', art, re.S)
    meta_bits = re.findall(r'<span>(.*?)</span>', meta.group(1)) if meta else []
    lede = re.search(r'<p class="lede">(.*?)</p>', art, re.S)
    refs = re.search(r'<section id="refs">.*?</section>', art, re.S)
    ref_items = re.findall(r'<li>', refs.group(0)) if refs else []
    body = re.sub(r'<section id="refs">.*?</section>', '', art, flags=re.S)
    return {
        'id': m.group(1),
        'type': 'card',
        'title': h1(art),
        'url': url_of(path),
        'course': parts[1],
        'series': parts[2],
        'series_title': text(meta_bits[1]) if len(meta_bits) > 1 else '',
        'summary': text(lede.group(1)) if lede else '',
        'sections': re.findall(r'<section id="([a-z]+)"', art),
        'has_figure': '<figure class="fig"' in art,
        'check_badges': body.count(CHECK_BADGE),
        'references': len(ref_items),
        'last_checked': last_checked(art),
    }


def discipline_map():
    """url -> discipline from the site's own search index (cards, chapters, calculators)."""
    p = os.path.join(DOCS, 'assets', 'search-index.json')
    try:
        return {e['u']: e.get('d', '') for e in json.load(open(p, encoding='utf-8'))}
    except (OSError, ValueError):
        return {}


def all_pages():
    out = []
    for d, dirs, files in os.walk(DOCS):
        dirs[:] = sorted(x for x in dirs if x != 'assets')
        for f in sorted(files):
            if f.endswith('.html'):
                out.append(os.path.join(d, f))
    return out

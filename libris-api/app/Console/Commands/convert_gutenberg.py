"""Convert Gutenberg's non-TXT editions in the private rsync staging directory."""
from html.parser import HTMLParser
from pathlib import Path
import sys

class TextParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []
        self.skip = False

    def handle_starttag(self, tag, attrs):
        if tag in ('head', 'style', 'script'):
            self.skip = True
        elif tag == 'img':
            label = dict(attrs).get('alt', '')
            if label != 'decorative':
                self.parts.append(label)
        elif tag in ('br', 'p', 'div', 'li', 'tr', 'h1', 'h2', 'h3', 'section'):
            self.parts.append('\n\n')
        elif tag == 'td':
            self.parts.append(' ')

    def handle_endtag(self, tag):
        if tag in ('head', 'style', 'script'):
            self.skip = False
        elif tag in ('p', 'div', 'li', 'tr', 'h1', 'h2', 'h3', 'section'):
            self.parts.append('\n\n')

    def handle_data(self, data):
        if not self.skip:
            self.parts.append(data)

book = sys.argv[1]
folder = Path(book)
folder.mkdir(exist_ok=True)
if book == '33283':
    parser = TextParser()
    parser.feed((folder / 'pg33283-images.html').read_text(encoding='utf8'))
    text = ''.join(parser.parts)
elif book == '5740':
    from pypdf import PdfReader
    pdf = PdfReader('5740-pdf.pdf')
    text = '\n\n'.join(page.extract_text() for page in pdf.pages)
    # Ligatures and punctuation in the original PDF's embedded font.
    text = text.translate({0:'(', 1:')', 16:'“', 17:'”', 18:'„', 21:'–',
                           22:'—', 27:'ff', 28:'fi', 29:'fl', 30:'ffi'})
else:
    raise ValueError(book)
(folder / f'pg{book}.txt').write_text(text, encoding='utf8')

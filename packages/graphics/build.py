"""Build a standalone offline playground using native ES modules and an import map."""
from pathlib import Path
import base64, json, re
root = Path(__file__).resolve().parent

def source_url(text):
    return 'data:text/javascript;base64,' + base64.b64encode(text.encode()).decode()

imports = {}
for path in sorted((root / 'src').glob('*.js')):
    code = re.sub(r"(['\"])\./([^'\"]+\.js)\1", lambda m: "'vf/" + m[2] + "'", path.read_text())
    imports['vf/' + path.name] = source_url(code)
code = (root / 'examples/playground.js').read_text().replace('../src/index.js', 'vf/index.js')
imports['vf/playground.js'] = source_url(code)
html = (root / 'examples/index.html').read_text().replace('<script type="module" src="./playground.js"></script>', '<script type="importmap">'+json.dumps({'imports':imports})+'</script>\n<script type="module">import "vf/playground.js";</script>')
(root / 'examples/standalone.html').write_text(html)

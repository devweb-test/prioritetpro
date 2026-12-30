import hashlib,io,json,shutil,tarfile
from pathlib import Path
from html.parser import HTMLParser
class Robots(HTMLParser):
 def __init__(self):super().__init__();self.values=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if tag=='meta' and a.get('name','').lower()=='robots':self.values.append(a.get('content',''))
root=Path.cwd().resolve();package=root/'.site-bootstrap'
expected=json.loads((package/'files.json').read_text())
archive=b''.join(p.read_bytes() for p in sorted(package.glob('part-*')))
assert hashlib.sha256(archive).hexdigest()=='51e0302fee7b941b15cf9d04c54ee78e18fb3b1c5b77c892f6c463b2a154913f','Archive checksum mismatch'
with tarfile.open(fileobj=io.BytesIO(archive),mode='r:gz') as tar:
 for member in tar:
  assert member.isfile(),'Unexpected archive entry'
  target=(root/member.name).resolve()
  assert target.is_relative_to(root) and '.git' not in Path(member.name).parts,'Unsafe archive path'
  target.parent.mkdir(parents=True,exist_ok=True)
  target.write_bytes(tar.extractfile(member).read())
  target.chmod(member.mode & 0o777)
for row in expected:
 data=(root/row['path']).read_bytes()
 sha=hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
 assert sha==row['sha'],'File checksum mismatch: '+row['path']
 if row['path'].endswith('.html'):
  parser=Robots();parser.feed(data.decode())
  assert parser.values and all('noindex' in v and 'nofollow' in v for v in parser.values),'Missing indexing prohibition'
shutil.rmtree(package)
print('Restored and verified',len(expected),'website files.')

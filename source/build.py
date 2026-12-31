"""Builds one app two ways: the Claude artifact, and the installable GitHub copy (extra: icons, saved for offline use, update notice)."""
import base64,hashlib,re,os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
page=open('page.html').read();REPO='../'
f=''.join('@font-face{font-family:Inter;font-weight:%d;font-display:swap;src:url(data:font/woff;base64,%s) format("woff")}'%(w,base64.b64encode(open(f'fonts/{n}.woff','rb').read()).decode()) for w,n in ((400,'Regular'),(500,'Medium'),(600,'SemiBold'),(700,'Bold')))
f='/* Inter 4.0, only the characters used here. Copyright 2016 The Inter Project Authors, SIL Open Font License 1.1 */\n'+f
def make(**x):
    p=page
    for k,v in x.items():p=p.replace(k and {'head':'<!--HEAD-->\n','install':'<!--INSTALL-->','share':'<!--SHARE-->','update':'<!--UPDATE-->','js':'/*INSTALLED*/\n'}[k],v)
    assert '<!--HEAD' not in p and '/*INSTALLED' not in p
    return p.replace('/*FONTS*/',f).replace('/*PK*/',open('pk.js').read().rstrip()).replace('/*UI*/',open('ui.js').read().rstrip())
a=make(head='',install='',share='',update='',js='');open('claude-copy.html','w').write(a)
parts={k:open(f'github/{n}').read() for k,n in (('head','head.html'),('install','install.html'),('share','share.html'),('update','update.html'),('js','installed.js'))}
g=make(**parts);g=re.sub(r'<meta name="claude:search"[^>]*>\n','',g)
open(REPO+'index.html','w').write(g)
man=open('github/manifest.webmanifest').read();open(REPO+'manifest.webmanifest','w').write(man)
h=hashlib.sha256((g+man).encode());[h.update(open(REPO+i,'rb').read()) for i in ('icon-180.png','icon-192.png','icon-512.png')]
open(REPO+'sw.js','w').write(open('github/sw.js').read().replace('HASH',h.hexdigest()[:10]))
print('Built ../index.html, ../sw.js and ../manifest.webmanifest, plus claude-copy.html for the Claude artifact')

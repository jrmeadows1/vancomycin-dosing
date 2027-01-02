"""Runs every check on ../../index.html and says pass or fail. Needs Node and Playwright (npm install playwright)."""
import os,re,subprocess,sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
CHECKS=[ # what it shows, commands, text that must appear, text that must not
 ('Simulated patients against separate math',['node patients.js','python3 patients.py'],[r'cases 57\d page errors \[\]',r'regimens outside 400-600: 0 \| problems 0'],[]),
 ('Suggested dose and the five best against trying every dose, 2,130 patients',['node picks.js','python3 picks.py'],[r'disagreements with brute force: 0\b'],[]),
 ('Child dosing against the guideline\'s method, 3,000 children',['node peds.js','python3 peds.py'],[r'3000 children',r'disagreements: 0\b'],[]),
 ('Levels before steady state, with and without a load',['node early.js','python3 early.py'],[r'disagreements: 0\b',r'no answer [0-3]\b',r'two close answers: \d,'],[]),
 ('Dialysis, AKI, CRRT, slow clearance, trough-only and pediatric doses',['node answers.js'],[r'wrong: 0 of \d\d',r'page errors \[\]'],[]),
 ('Random and messy entries on every screen',['node messy.js'],[r'problems 0 \| page errors 0'],[]),
 ('Nothing cut off, 320 to 430 px wide',['node widths.js'],[rf'{w} px: nothing cut off' for w in (430,412,390,375,360,344,320)]+[r'page errors \[\]'],[]),
 ('Works offline, installs and updates',['node offline.js'],[r'installabilityErrors":\[\]',r'server off, reload: Give',r'notice true \| numbers kept 2000',r'after Update: Version 2\.1 \| numbers 2000',r'blank: Version 2\.2',r'errors \[\]'],[r'ERR ']),
]
for f in ('patients.json','picks.json','peds.json','early.json'):
    if os.path.exists(f):os.remove(f)
bad=0
for name,cmds,want,avoid in CHECKS:
    out=''
    for c in cmds:
        r=subprocess.run(c.split(),capture_output=True,text=True);out+=r.stdout+r.stderr
    miss=[w for w in want if not re.search(w,out)]+[w for w in avoid if re.search(w,out)]
    print('PASS' if not miss else 'FAIL',name)
    if miss:bad+=1;print('  problem:',miss,'\n  '+out[-1500:].replace('\n','\n  '))
sys.exit(bad>0)

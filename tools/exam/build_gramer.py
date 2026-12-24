#!/usr/bin/env python3
"""tools/exam/gramer/gpN.txt (biçim: tools/build_decks.py) → data/exam_gramer.js

"Sınav için" ayarı açıkken 2年文法 N destesinde yalnızca bu cümleler ve kelimeleri sorulur; data/decks.js değişmez.
Kullanım: python3 tools/exam/build_gramer.py
"""
import glob, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from build_decks import build

out = {}
for f in sorted(glob.glob(os.path.join(HERE, 'gramer', '*.txt'))):
    for d in build(f):
        out[d['id']] = {'p': d['p'], 'sents': d['sents'], 'words': d['words']}
        print('%s: %d cümle, %d kelime' % (d['title'], len(d['sents']), len(d['words'])))
with open(os.path.join(ROOT, 'data', 'exam_gramer.js'), 'w', encoding='utf-8') as fh:
    fh.write('// tools/exam/build_gramer.py ile üretildi; elle düzenleme\nwindow.EXAM_GRAMMAR = '
             + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')

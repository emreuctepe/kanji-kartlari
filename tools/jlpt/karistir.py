#!/usr/bin/env python3
"""nX_cumleler.md → karisik_nX.txt: sabit tohumla karıştırıp 20'lik destelere böler.
Kullanım: python3 karistir.py n3_cumleler.md j3d 20261210 karisik_n3.txt
Dağılım bir kez üretilir; sonra yeniden karıştırma (desteler bu dosyaya göre yazılıyor)."""
import random, re, sys
md, pre, seed, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
items, seen, tag = [], set(), None
for l in open(md, encoding='utf-8'):
    m = re.match(r'^### \S+ \[(\w+)\]', l)
    if m: tag = m.group(1); continue
    if l.startswith('- ') and tag:
        s = l[2:].strip()
        if s not in seen: seen.add(s); items.append((tag, s))
random.Random(seed).shuffle(items)
n = (len(items) + 19) // 20
with open(out, 'w', encoding='utf-8') as f:
    f.write('# Faz 2 dağılımı (seed %d, %d cümle = %d deste). Her "@ %sN" altında o destenin cümleleri; kaynak etiketi [..]\n' % (seed, len(items), n, pre))
    for i in range(n):
        f.write('@ %s%d\n' % (pre, i + 1))
        for t, s in items[i * 20:(i + 1) * 20]: f.write('[%s] %s\n' % (t, s))
print(len(items), n)

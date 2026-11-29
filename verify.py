import re

with open('index.html', encoding='utf-8') as f:
    html = f.read()
with open('script.js', encoding='utf-8') as f:
    js = f.read()

ids = re.findall(r'id="(chart-[^"]+|heatmap[^"]*|top10[^"]*|kpi-[^"]+|loading[^"]+|btn-[^"]+|filter-[^"]+)"', html)
print('IDs defined in HTML vs script.js:')
missing = []
for i in sorted(set(ids)):
    present = i in js
    if not present:
        missing.append(i)
    print(f'  {i}: {"OK" if present else "MISSING"}')

if missing:
    print(f'\nMISSING in script.js: {missing}')
else:
    print('\nAll IDs accounted for!')

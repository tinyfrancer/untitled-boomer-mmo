# packs just these figures again: python3 only.py rag goblin ...
import sys,json,export as e
c='out/sheets.cache.json';C=json.load(open(c))
for i in sys.argv[1:]:_,n,o=e.do(i);C.update(o);print(i,n//1024)
json.dump(C,open(c,'w'),separators=(',',':'))

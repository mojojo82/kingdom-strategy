H='html body:not(#s1):not(#s2):not(#s3):not(#s4):not(#s5) #heroDetailOverlay '
al=open('/tmp/scan/all.js').read()
def f(src,dst,old,new,allm=None):
  s=open(src+'.js').read(); B=(940,790,1270,700,671,670)
  for b in B: s=s.replace(f'{b-old}px',f'@{b}@')
  s=s.replace(f'height:{630-old}px',f'height:{630-new}px').replace(f'0 -{640+old}px',f'0 -{640+new}px')
  for b in B: s=s.replace(f'@{b}@',f'{b-new}px')
  s=s.replace('padding-bottom:92px','padding-bottom:122px')
  i=s.index('textContent=`')+13; s=s[:i]+H+'.hc-pic video.hd-portrait-vid{object-position:50% 0 !important}\n'+s[i:]
  if allm: s=s[:s.index('setTimeout(()=>{game.state.heroes["')]+'})();\n'+al
  open(dst+'.js','w').write(s)
f('k90','K',90,110);f('ks90','KS',90,110);f('b90','B',90,110);f('b210','B2',210,230);f('k175','k',175,190);f('ks175','ks',175,190);f('b175','b',175,190);f('k90','A1',90,110,1);f('k175','A2',175,190,1)

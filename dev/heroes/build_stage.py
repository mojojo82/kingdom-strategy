"""v2223 Heroes screen art. For every hero: art/heroes/stage/<hero>.webp (the stage with the hero on it = first frame, also the poster) and, when he has a battle idle, <hero>_idle.mp4 (the same stage, moving).
The stage is baked in, so no see-through video is needed (iPhone) and Unity plays the same file. Idle frames: art/originals/heroes/<hero>/large/idle (Atlas clips, first = last frame, 24 fps). Heroes without one
(Gareth, Zarek) use their standing picture, art/originals/heroes/stage/<hero>_cut.png. Backgrounds first: node dev/heroes/stage_bg.js.   python3 dev/heroes/build_stage.py [hero ...]"""
import glob,os,subprocess,sys
import numpy as np
from PIL import Image
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); O=R+'/art/originals/heroes/'; OUT=R+'/art/heroes/stage/'; Z=1.7; W,H=1292,986   # 760 x 580 css px
FX,FY=380,479   # where the feet stand
# hero: (height in css px of his first frame, weapon and all; people ~290, giants 350), rarity
S=dict(halo7=(350,'legendary'),baelgor=(335,'legendary'),caelum=(312,'legendary'),zarek=(330,'legendary'),tom=(300,'legendary'),roran=(325,'legendary'),hanzo=(255,'legendary'),kessa=(288,'legendary'),ironlily=(245,'legendary'),
 aurek=(300,'epic'),bram=(338,'epic'),seraphine=(318,'epic'),gareth=(262,'epic'),vesper=(296,'epic'),lyra=(296,'epic'),sera=(288,'epic'),juno=(285,'epic'),torvald=(292,'rare'),pip=(290,'rare'))
DIR=dict(baelgor='siphon')
def box(im,t=60): return im.getchannel('A').point(lambda v:255 if v>t else 0).getbbox()
for k in (sys.argv[1:] or S):
  h,r=S[k]; bg=Image.open(f'{O}stage/bg_{r}.png').convert('RGB'); assert bg.size[0]-W in(0,1) and abs(bg.size[1]-H)<3,bg.size; bg=bg.resize((W,H)) if bg.size!=(W,H) else bg
  fs=sorted(glob.glob(f'{O}{DIR.get(k,k)}/large/idle/*.webp')); F=[Image.open(f).convert('RGBA') for f in fs] or [Image.open(f'{O}stage/{k}_cut.png').convert('RGBA')]
  b=box(F[0]); s=h*Z/(b[3]-b[1]); U=[box(f) for f in F[::4]]; x0,x1=min(u[0] for u in U),max(u[2] for u in U); a=np.asarray(F[0])[...,3]; n=max(4,int((b[3]-b[1])*.07)); xs=np.where((a[b[3]-n:b[3]]>90).any(0))[0]; fx=(xs.min()+xs.max())/2
  X=FX*Z-fx*s; L,Q=X+x0*s,X+x1*s; lim=186*Z   # everything he waves about stays inside a 375 px phone
  sh=0
  if Q-L<2*lim: sh=max(0,FX*Z-lim-L)-max(0,Q-FX*Z-lim)
  else: sh=FX*Z-(L+Q)/2
  X+=sh; Y=FY*Z-b[3]*s
  def comp(f): g=f.resize((round(f.width*s),round(f.height*s)),Image.LANCZOS); c=bg.copy(); c.paste(g,(round(X),round(Y)),g); return c
  c0=comp(F[0]); c0.save(OUT+k+'.webp',quality=86,method=6); kb=0
  if fs:
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','24','-i','-','-an','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','slow','-profile:v','high','-crf','25','-bf','0','-g','48','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart',OUT+k+'_idle.mp4'],stdin=subprocess.PIPE)
    for f in F: p.stdin.write(comp(f).tobytes())
    p.stdin.close(); p.wait(); kb=os.path.getsize(OUT+k+'_idle.mp4')//1024
  print(f'{k:10} {len(fs):3} frames  x{s/Z:.2f} zoom  reach {int((L+sh)/Z-FX)}..{int((Q+sh)/Z-FX)}  feet moved {sh/Z:.0f}  poster {os.path.getsize(OUT+k+".webp")//1024} KB  video {kb} KB')

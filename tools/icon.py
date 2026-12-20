from PIL import Image, ImageDraw
import sys
out=sys.argv[1]
S=1024
im=Image.new('RGB',(S,S))
d=ImageDraw.Draw(im)
top=(124,199,245); bot=(191,230,255)
for y in range(S):
    t=y/S; d.line([(0,y),(S,y)],fill=tuple(int(top[i]+(bot[i]-top[i])*t) for i in range(3)))
# grass
d.rectangle([0,820,S,S],fill=(76,175,58)); d.rectangle([0,820,S,846],fill=(60,150,45))
def block(x,y,w,h,c):
    dark=tuple(int(v*.72) for v in c); light=tuple(min(255,int(v*1.18)) for v in c)
    d.rounded_rectangle([x,y,x+w,y+h],radius=22,fill=dark)
    d.rounded_rectangle([x,y,x+w,y+h-22],radius=22,fill=c)
    d.rounded_rectangle([x+22,y+18,x+w-22,y+44],radius=12,fill=light)
B=(29,95,209);R=(214,51,47);Y=(255,207,51);W=(165,107,50)
bw=210;bh=170
x0=(S-3*bw)//2
# bottom row
block(x0,650,bw,bh,B); block(x0+bw,650,bw,bh,W); block(x0+2*bw,650,bw,bh,R)
block(x0+bw//2,480,bw,bh,Y); block(x0+bw//2+bw,480,bw,bh,B)
# roof
d.polygon([(x0+bw//2-40,480),(S//2,250),(x0+bw//2+2*bw+40,480)],fill=(214,51,47))
d.polygon([(x0+bw//2-40,480),(S//2,250),(S//2,300),(x0+bw//2+10,480)],fill=(240,90,80))
# door window on wood block
d.rounded_rectangle([x0+bw+70,700,x0+bw+140,820],radius=30,fill=(90,55,25))
im.save(out+'/icon-1024.png')
for n in (512,192,180):
    im.resize((n,n),Image.LANCZOS).save(f'{out}/icon-{n}.png')

"""Original vector engraving for the masthead, drawn from architectural primitives."""
from pathlib import Path
from math import sin,cos,pi
out=[]
def svg(s):
    out.append(s)
def line(x,y,x2,y2,stroke='#83b4b8',width=.65,opacity=1):
    svg(f'<path d="M{x:g} {y:g}L{x2:g} {y2:g}" stroke="{stroke}" stroke-width="{width}" opacity="{opacity}"/>')
def rect(x,y,w,h,fill,stroke='#82aaa9',width=.6):
    svg(f'<rect x="{x:g}" y="{y:g}" width="{w:g}" height="{h:g}" fill="{fill}" stroke="{stroke}" stroke-width="{width}"/>')
def use(id,x,y,extra=''):
    svg(f'<use href="#{id}" transform="translate({x:g} {y:g}) {extra}"/>')
def group(transform):
    svg(f'<g transform="{transform}">')
def end():
    svg('</g>')
ink='#0b2333'
light='#c9dcd5'
mid='#527a80'
shade='#21414e'
svg('''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 360" fill="none">
<title>Стилизиран съд с колонада и везни</title>
<defs>
 <pattern id="diag" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 3L3 0" stroke="#90b5b4" stroke-width=".58"/></pattern>
 <pattern id="stone" width="31" height="17" patternUnits="userSpaceOnUse"><path d="M0 0H31M0 8.5H31M15 0V8.5M0 8.5V17" stroke="#6b9093" stroke-width=".6"/></pattern>
 <pattern id="dots" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r=".7" fill="#88cfc6"/></pattern>
 <linearGradient id="col"><stop stop-color="#78979b"/><stop offset=".24" stop-color="#bdcdc4"/><stop offset=".45" stop-color="#669093"/><stop offset=".77" stop-color="#163341"/><stop offset="1" stop-color="#081b2a"/></linearGradient>
 <g id="window">''')
rect(-3,-3,30,55,'url(#diag)')
rect(0,0,24,52,ink)
rect(3,3,18,46,'url(#diag)')
rect(6,5,14,43,ink)
for y in (16,26,34,41):
    line(5,y,19,y,mid)
line(12,4,12,48,mid)
for y in [-7,-5,-3,52,55,57]:
    line(-5,y,29,y)
svg('</g><g id="pillar">')
rect(-21,0,42,5,shade,light)
rect(-19,5,38,3,ink)
svg('<path d="M-15 24L-18 194H18L15 24Z" fill="url(#col)" stroke="#d4e4db"/>')
for i in range(-7,8):
    a=sin(i/7*pi/2)*14
    line(a,26,a*1.17,193,ink,.85,.96)
    line(a+.84,26,a*1.17+.84,193,light,.4,.65)
for i in range(19):
    line(-15,26+i*1.3,15,26+i*1.3,ink,.55,1-i*.05)
for y,w,f in [(8,18,mid),(11,17,ink),(15,15,mid),(19,16,ink),(22,16,mid),(194,18,mid),(197,20,ink),(200,21,mid),(204,22,ink)]:
    rect(-w,y,2*w,3.8,f,light,.65)
for i in range(-4,5):
    svg(f'<path d="M{i*3} 20q-4 -5 0 -9q4 4 0 9" stroke="{light}" stroke-width=".7" fill="{shade}"/>')
for x in [-16,16]:
    svg(f'<circle cx="{x}" cy="12" r="4.3" stroke="{light}" fill="{ink}"/><circle cx="{x}" cy="12" r="2" stroke="{light}"/>')
svg('</g><g id="bay">')
rect(0,0,51,238,'url(#stone)',mid)
rect(4,4,43,224,shade)
for y in [22,95,167]:
    use('window',14,y)
rect(0,0,5,233,'url(#diag)')
for y in [1,79,81,151,154,225,230]:
    line(-1,y,51,y)
svg('</g><g id="wing">')
rect(0,-29,408,285,ink)
for i in range(8):
    use('bay',51*i,0)
for y,h,f in [(-40,3,mid),(-36,3,ink),(-31,5,shade),(-26,12,'url(#diag)'),(-14,7,ink),(-7,5,mid),(233,19,'url(#diag)')]:
    rect(-4,y,416,h,f)
for i in range(51):
    rect(i*8,-24,3,7,ink,mid)
svg('''</g><g id="balance" stroke="#c6d6c9" stroke-width="1.7" stroke-linejoin="round">
 <path d="M0 -20V19M-11 20H11M-6 17H6M-29 -9Q-19 -15 -10 -11T0 -13Q5 -8 12 -11T29 -9"/>
 <circle r="2.5" cy="-19" fill="#99c1b6"/>
 <path d="M-24 -10L-34 7H-14L-24 -10M24 -10L14 7H34L24 -10" stroke-width=".95"/>
 <path d="M-34 7Q-24 19 -14 7ZM14 7Q24 19 34 7Z" fill="#b9c9b9"/>
</g></defs>
<path d="M0 0H840V360H0Z" fill="url(#dots)" opacity=".22"/>
<g stroke="#69cebe" stroke-width=".65" opacity=".48">''')
for r in (103,171,226,242,306):
    svg(f'<circle cx="457" cy="216" r="{r}" '+('stroke-dasharray="1 6" ' if r in [103,242] else '')+'/>')
for i in range(0,360,3):
    a=pi*i/180
    d=232 if i%15==0 else 229
    line(457+226*cos(a),216+226*sin(a),457+d*cos(a),216+d*sin(a),'#91e0c3',1)
for x,y in [(208,0),(790,3),(195,243),(813,276),(457,0)]:
    line(457,216,x,y,'#75bdae',.5)
end()
for x,y in [(301,52),(625,65),(718,56),(163,131),(725,208)]:
    svg(f'<circle cx="{x}" cy="{y}" r="6" stroke="#46b9aa" opacity=".55"/><circle cx="{x}" cy="{y}" r="2.7" fill="#86e4c9"/>')
# Receding wings and a deeper shadow behind the portico.
group('matrix(.73 -.115 0 .76 -8 191)')
use('wing',0,0)
end()
group('matrix(.68 .21 0 .88 580 114)')
use('wing',0,0)
end()
group('matrix(.72 .285 0 1 607 107)')
rect(0,-36,125,273,ink)
for i in (0,1):
    use('bay',i*52+10,-3)
for y in (-37,-32,-29,-24,-14,-8,0,214,220,224,230):
    line(-2,y,126,y,light,.9)
for i in (0,1,2):
    use('pillar',i*42+16,3,'scale(.8 1)')
rect(-3,-29,126,262,ink,'none')
svg('<path d="M0 -30H124V230H0Z" fill="url(#stone)"/>')
for i in (10,51,92):
    for y in (12,86,160):
        use('window',i,y)
for y in (-28,-25,-22,-9,-3,0,216,220,225):
    line(-1,y,125,y)
end()
group('matrix(1 -.116 0 1 227 151)')
rect(-2,-35,384,262,ink)
for i in range(7):
    x=27+54*i
    rect(x,4,36,202,'url(#diag)',shade)
    for y in (26,94):
        use('window',x+5,y)
    rect(x+1,158,34,49,ink)
    rect(x+4,161,28,47,'url(#diag)',mid)
    line(x+18,158,x+18,207)
for i in range(8):
    use('pillar',3+i*53.5,0)
for y,w,h,f in [(-43,11,6,mid),(-37,10,5,ink),(-32,8,7,'url(#diag)'),(-26,5,19,shade),(-8,7,4,ink),(-4,5,5,mid)]:
    rect(-w,y,380+2*w,h,f,light,.85)
for i in range(48):
    rect(i*8,-30,3,4,ink,light,.55)
for i in range(16):
    x=i*24.8
    for j in (0,2,4,6):
        line(x+j,-25,x+j,-9,light,.5)
    svg(f'<circle cx="{x+15}" cy="-17" r="3" stroke="{light}" stroke-width=".6"/>')
for x,y,w,f in [(211,1,1,shade),(201,6,1,mid),(195,12,1,ink),(182,20,1,'url(#diag)'),(159,29,.7,ink)]:
    svg(f'<path d="M{190-x} {-38-y}L190 {-115+y*.63}L{190+x} {-38-y}Z" fill="{f}" stroke="{light}" stroke-width="{w}"/>')
use('balance',190,-81,'scale(.66)')
for side in (-1,1):
    for i in range(9):
        x=190+side*(34+i*9)
        y=-82+1.6*i
        line(x,y,x+side*7,y-4,light,1.3)
        line(x,y+1,x+side*6,y+5,mid,1.4)
    line(190+side*29,-83,190+side*117,-67,light,.85)
for i in range(53):
    x=190+(i-26)*7.4
    y=-108+abs(i-26)*2.63
    line(x,y,x,y+3,light,1.9)
for i in range(13):
    rect(-19-i*5.7,208+i*5,418+i*11.4,5,ink if i%2 else shade,light,.65)
end()
svg('</svg>')
(Path(__file__).resolve().parents[2]/'judicial-radar/court.svg').write_text('\n'.join(out)+'\n')

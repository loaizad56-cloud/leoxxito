# Genera js/logo.js: el logotipo de Leoxxito (letras y león) como dibujo vectorial.
# Las letras parten de Hanken Grotesk Black (licencia OFL); el león es original.
import math,os
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
f=instantiateVariableFont(TTFont(R+'/pruebas/hanken.woff2'),{'wght':900}); gs=f.getGlyphSet(); cm=f.getBestCmap()
n=lambda v:f'{v:.1f}'.rstrip('0').rstrip('.')
def leon():
    # Dibujo en 100x100: melena de pétalos, orejas, cara, ojos, hocico y bigotes.
    k=13; p=[]
    for i in range(k):
        a=2*math.pi*i/k-math.pi/2; p.append(f'<circle cx="{n(50+34*math.cos(a))}" cy="{n(50+34*math.sin(a))}" r="14.5"/>')
    return ('<g fill="#ff9d1c">'+''.join(p)+'<circle cx="50" cy="50" r="36"/></g>'
     '<g fill="#ffd57a"><circle cx="27.5" cy="30" r="9"/><circle cx="72.5" cy="30" r="9"/></g><g fill="#ff9d1c"><circle cx="28.5" cy="31" r="4.3"/><circle cx="71.5" cy="31" r="4.3"/></g>'
     '<path fill="#ffd57a" d="M50 23c17 0 27 11 27 27 0 17-12 28-27 28S23 67 23 50c0-16 10-27 27-27z"/>'
     '<path fill="#fff3d6" d="M50 54c4-3 14-1 14 8 0 8-7 12.500-14 12.500S36 70 36 62c0-9 10-11 14-8z"/>'
     '<g fill="#1c1020"><circle cx="38" cy="46.500" r="4.400"/><circle cx="62" cy="46.500" r="4.400"/><path d="M43.500 53.500h13c2 0 2.600 2 1.300 3.300l-5.600 5.200c-1.300 1.200-3.100 1.200-4.400 0l-5.600-5.200c-1.300-1.300-.7-3.300 1.300-3.300z"/></g>'
     '<g fill="#fff"><circle cx="39.500" cy="45" r="1.400"/><circle cx="63.500" cy="45" r="1.400"/></g>'
     '<path fill="none" stroke="#1c1020" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" d="M50 62v3.500M43 65.500c1.500 3.800 5.500 3.800 7 0 1.500 3.800 5.500 3.800 7 0"/>')
x=0; partes=[]; leonx=None; pto=''
SEP={'l':18,'e':26,'L':22,'x1':-34,'x2':16,'i':20,'t':14}
def letra(ch,x):
    g=gs[cm[ord(ch)]]; pen=SVGPathPen(gs,ntos=n); g.draw(TransformPen(pen,(1,0,0,-1,x,0))); return pen.getCommands(),g.width
seq=[('l','l'),('e','e'),('L','L'),('x','x1'),('x','x2'),('i','i'),('t','t'),('o','o')]
for ch,k in seq:
    if ch=='L': partes.append(('L',x)); x+=700+SEP['L']; continue
    d,w=letra(ch if ch!='i' else 'ı' if ord('ı') in cm else 'i',x)
    partes.append((ch,d)); 
    if ch=='i': ix=x+w/2
    x+=w+SEP.get(k,0)
W=x
letras=''.join(d for c,d in partes if c!='L'); lx=[d for c,d in partes if c=='L'][0]
svg=(f'<svg class="logo" viewBox="-30 -800 {n(W+60)} 900" role="img" aria-label="Leoxxito"><path fill="currentColor" stroke="currentColor" stroke-width="20" stroke-linejoin="round" d="{letras}"/>'
     f'<circle cx="{n(ix)}" cy="-655" r="98" fill="#ff9d1c"/><g transform="translate({n(lx-15)} -625) scale(7.3)">{leon()}</g></svg>')
leo=f'<svg class="leon" viewBox="0 0 100 100" aria-hidden="true">{leon()}</svg>'
open(R+'/js/logo.js','w').write('// Generado por pruebas/logo.py. No editar a mano.\nconst LOGO = `'+svg+'`;\nconst LEON = `'+leo+'`;\nif (typeof module !== \'undefined\') module.exports = { LOGO, LEON };\n')
print(len(svg),'ı' if ord('ı') in cm else 'sin ı', W)

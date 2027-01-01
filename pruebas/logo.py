# Genera js/logo.js: el logotipo de Leoxxito (león asomado sobre el letrero) como dibujo vectorial.
# Las letras parten de Red Hat Display Black (licencia OFL); el león es original y está en pruebas/leon.svg.
# Necesita: pip install fonttools brotli
import os,re
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
f=instantiateVariableFont(TTFont(R+'/pruebas/red-hat.woff2'),{'wght':900}); gs=f.getGlyphSet(); cm=f.getBestCmap(); em=f['head'].unitsPerEm
n=lambda v:f'{v:.1f}'.rstrip('0').rstrip('.')
ORO,TINTA,ROJO,NOCHE='#ffc93d','#1b1420','#d0142f','#121016'
leon=re.search(r'<svg[^>]*>\n(.*)\n</svg>',open(R+'/pruebas/leon.svg').read(),re.S).group(1)
def letras(t,cx,base,alto,ancho):
    # Texto centrado en cx, con la línea base en «base», ajustado exactamente al ancho pedido.
    w=sum(gs[cm[ord(c)]].width for c in t); sx=ancho/w; sy=alto/em; x=cx-ancho/2; d=''
    for c in t:
        pen=SVGPathPen(gs,ntos=n); gs[cm[ord(c)]].draw(TransformPen(pen,(sx,0,0,-sy,x,base))); d+=pen.getCommands(); x+=gs[cm[ord(c)]].width*sx
    return f'<path fill="#fff" d="{d}"/>'
def garra(x,y,borde):
    return (f'<g transform="translate({x} {y})"><path fill="{ORO}" stroke="{borde}" stroke-width="7" d="M-27 24V2C-27 -32 27 -32 27 2V24C27 36 10 38 9 28C8 38 -8 38 -9 28C-10 38 -27 36 -27 24Z"/>'
            f'<path fill="none" stroke="{TINTA}" stroke-width="4.5" stroke-linecap="round" d="M-9 12V26M9 12V26"/></g>')
logo=('<svg class="logo" viewBox="10 30 600 360" role="img" aria-label="Leoxxito">'
      f'<g transform="translate(160 2) scale(1.5)">{leon}</g><rect x="14" y="222" width="592" height="164" rx="34" fill="{ROJO}" stroke="{NOCHE}" stroke-width="8"/>'
      f'{letras("leoxxito",310,346,124,510)}{garra(118,222,NOCHE)}{garra(502,222,NOCHE)}</svg>')
icono=('<svg class="leon" viewBox="0 0 200 200" aria-hidden="true">'
       f'<g transform="translate(20 11) scale(.8)">{leon}</g><path fill="{ROJO}" d="M0 128H200V200H0Z"/>{letras("CVL",100,184,62,112)}'
       f'<g transform="translate(-4 47) scale(.64)">{garra(48,128,ROJO)}{garra(277,128,ROJO)}</g></svg>')
open(R+'/js/logo.js','w').write("// Generado por pruebas/logo.py. No editar a mano.\nconst LOGO = `"+logo+"`;\nconst LEON = `"+icono+"`;\nif (typeof module !== 'undefined') module.exports = { LOGO, LEON };\n")
print(len(logo),len(icono))

# -*- coding: utf-8 -*-
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "scripts"))
from diagram_lib import *
use_profile("violet")  # ejemplo de perfil de marca; cambiar por "default", "tidyplots" u otro perfil
import diagram_lib as lib
out = {}
warn_by_diagram = {}

def _record(name, markup):
    out[name] = markup
    if lib.warnings:
        warn_by_diagram[name] = list(lib.warnings)
    reset_warnings()

# ---------- 1. Flujo de valor ----------
reset_warnings()
m='flujo'; B=[]
W,H=160,72; xs=[104,288,472,656]; r1,r2=100,220
steps=[("1 · Publicar",["el organizador crea","el evento y sus tiers"]),("2 · Descubrir",["marketplace, links","y amigos que van"]),
("3 · Comprar",["compra o reclamo","de entradas"]),("4 · Distribuir",["asignar, ceder,","jams y kickbacks"]),
("5 · Firmar el QR",["el titular reclama","y muestra su QR"]),("6 · Validar",["en la puerta, con","o sin conexión"]),
("7 · Liquidar",["pago al organizador","y facturación"]),("8 · Relación",["analítica y","próximos eventos"])]
pos=[(xs[0],r1),(xs[1],r1),(xs[2],r1),(xs[3],r1),(xs[3],r2),(xs[2],r2),(xs[1],r2),(xs[0],r2)]
for i in range(3): B.append(path(f'M{xs[i]+W/2} {r1}H{xs[i+1]-W/2}',m))
B.append(path(f'M{xs[3]} {r1+H/2}V{r2-H/2}',m))
for i in (3,2,1): B.append(path(f'M{xs[i]-W/2} {r2}H{xs[i-1]+W/2}',m))
B.append(path(f'M{xs[0]} {r2-H/2}V{r1+H/2}',m,dashed=True))
B.append(text(xs[0]+10,(r1+r2)/2+4,'vuelve a empezar','dg-quiet',11.5,400,'start'))
for i,(n,l) in enumerate(steps): B.append(box(pos[i][0],pos[i][1],W,H,n,l,'acc' if i==2 else 'box'))
_record('19-flujo-de-valor', svg(m,r2+H/2+24,'Cada evento recorre ocho pasos y alimenta al siguiente',''.join(B)))

# ---------- 2. Contexto ----------
m='ctx'; B=[]
LW=216; lx=24+LW/2; rx=736-LW/2; bh=52
lys=[108+64*i for i in range(6)]; rys=[108+64*i for i in range(7)]
ocx=380; ow=128; otop=rys[0]-bh/2; obot=rys[-1]+bh/2
B.append(text(24,74,'QUIÉN USA LA PLATAFORMA','dg-quiet',11,600,'start'))
B.append(text(736,74,'SERVICIOS EXTERNOS','dg-quiet',11,600,'end'))
actors=[("Visitante sin cuenta",["ve eventos y páginas públicas"]),("Usuario asistente",["compra, comparte y entra"]),
("Adulto responsable",["supervisa la cuenta del menor"]),("Organizador",["publica, vende, analiza, cobra"]),
("Portería y Caja",["valida y vende en la puerta"]),("Equipo interno",["aprueba, revisa y audita"])]
exts=[("Pasarela de pagos",["procesador local · cobros"]),("Verificación de identidad",["lee documento y selfie"]),
("Mensajería",["SMS, WhatsApp, correo, push"]),("Facturación electrónica",["proveedor fiscal"]),
("Bancos",["transferencias a organizadores"]),("Mapas",["ubicaciones y geocodificación"]),("Tiendas de apps",["distribuyen la app móvil"])]
for y in lys: B.append(path(f'M{24+LW} {y}H{ocx-ow/2}',m))
for i,y in enumerate(rys):
    B.append(path(f'M{736-LW} {y}H{ocx+ow/2}',m) if i==6 else path(f'M{ocx+ow/2} {y}H{736-LW}',m))
for (n,l),y in zip(actors,lys): B.append(box(lx,y,LW,bh,n,l,'person',rx=18))
for (n,l),y in zip(exts,rys): B.append(box(rx,y,LW,bh,n,l,'ext'))
B.append(box(ocx,(otop+obot)/2,ow,obot-otop,'PLATAFORMA',['sistema de','entradas con','capa social'],'acc',name_size=15))
h=rys[-1]+bh/2+48
B.append(legend(h-18,['Fondo gris: personas','Borde punteado: sistemas externos','Acento: el sistema que construimos']))
_record('19-contexto', svg(m,h,'Seis tipos de usuarios y siete servicios externos rodean al sistema',''.join(B)))

# ---------- 3. Contenedores ----------
m='cont'; B=[]
cx=[115,285,455,625]; cw=150
B.append(band(24,116,692,480,'PLATAFORMA',40,138))
# people
for x,n in zip(cx,["Usuarios y puerta","Visitantes","Organizadores","Equipo interno"]):
    B.append(path(f'M{x} 98V150',m))
    B.append(box(x,80,cw,36,n,(),'person',rx=18))
# clients
B.append(elbow([(170,222),(170,242),(232,242),(232,262)],m))
B.append(edge_label(201,234,'HTTPS'))
for x in cx: B.append(path(f'M{x} 222V262',m))
cl=[("App móvil",["iOS y Android","billetera y puerta"]),("Web pública",["SSR y CDN","páginas y deeplinks"]),
("Panel organizador",["SPA web","ventas y analítica"]),("Panel interno",["SPA restringida","KYC y auditoría"])]
for x,(n,l) in zip(cx,cl): B.append(box(x,186,cw,72,n,l))
# row2
B.append(box(115,298,150,72,"Validación",["servicio aparte","QR online y offline"]))
B.append(box(455,298,490,72,"API central · monolito modular",["TypeScript, Kotlin o Go","reglas de negocio de todos los dominios"],'acc'))
B.append(path('M115 334V370',m)); B.append(path('M455 334V370',m))
B.append(edge_label(463,355,'lee y escribe','start'))
# data band
B.append(f'<rect x="40" y="370" width="660" height="90" rx="8" class="dg-band" stroke-width="1"/>')
B.append(text(52,386,'Datos','dg-quiet',11,600,'start'))
sx=[108,239,370,501,632]
st=[("Redis",["caché y cupos"]),("PostgreSQL",["transaccional"]),("Objetos",["flyers · CDN"]),("Bóveda",["CI cifrada"]),("Analítica",["columnar"])]
for x,(n,l) in zip(sx,st): B.append(store(x,424,112,52,n,l))
# row4
B.append(path('M239 450V500',m)); B.append(edge_label(247,484,'relay del outbox','start'))
B.append(box(239,536,112,72,"Cola",["eventos","outbox → cola"]))
B.append(path('M295 536H330',m))
B.append(box(485,536,310,72,"Workers",["procesos en segundo plano","avisos, conciliación, liquidación, facturas"]))
B.append(path('M600 500V460',m)); B.append(edge_label(608,484,'escribe','start'))
# externals (tramos paralelos separados >= 14px, puertos distribuidos en Workers y API, sin cruces)
ex=[(108,"Mensajería",["SMS, WhatsApp"]),(239,"Facturación",["comprobantes"]),(370,"Bancos",["transferencias"]),(501,"Pasarela",["cobros"]),(632,"KYC",["identidad"])]
B.append(elbow([(342,572),(342,608),(108,608),(108,644)],m))
B.append(elbow([(356,572),(356,622),(239,622),(239,644)],m))
B.append(path('M370 572V644',m))
B.append(elbow([(700,308),(728,308),(728,608),(501,608),(501,644)],m))
B.append(elbow([(700,288),(742,288),(742,622),(632,622),(632,644)],m))
for x,n,l in ex: B.append(box(x,668,112,48,n,l,'ext'))
B.append(legend(724,['Fondo gris: personas','Borde punteado: sistemas externos','Acento: núcleo de reglas de negocio']))
_record('19-contenedores', svg(m,740,'Una API central, un validador aparte y procesos en segundo plano',''.join(B)))

# ---------- 4. Componentes ----------
m='comp'; B=[]
cols=[("PLATAFORMA",["Identidad|y acceso","Verificación|de identidad","Organizaciones|y roles","Privacidad y|consentimientos","Parámetros|y auditoría","Moderación"]),
("COMERCIO",["Catálogo|de eventos*","Inventario|y cupos*","Órdenes|y pagos*","Motor de fees","Créditos|y planes","Liquidación","Facturación"]),
("ENTRADAS",["Entradas|y billetera*","Asignación y|transferencias","Claves y QR*"]),
("SOCIAL",["Amigos y|privacidad social","Jams","Kickbacks|y atribución","Marketplace|y búsqueda*"])]
gx=[24,206,388,570]; gw=166; gy=76; mh=44; gap=10
maxn=7; gh=48+maxn*(mh+gap)+6
for x,(name,mods) in zip(gx,cols):
    B.append(band(x,gy,gw,gh,name,x+14,gy+22))
    for i,mm in enumerate(mods):
        acc=mm.endswith('*'); mm=mm.rstrip('*'); parts=mm.split('|')
        cy=gy+40+i*(mh+gap)+mh/2; bx=x+16; bw=gw-32
        B.append(f'<rect x="{bx}" y="{cy-mh/2}" width="{bw}" height="{mh}" rx="8" class="dg-{"acc" if acc else "box"}" stroke-width="{2 if acc else 1.25}"/>')
        for j,p in enumerate(parts):
            lib.check(p,bw,6.9)
            yy=cy+4.5 if len(parts)==1 else cy-3+15*j
            B.append(text(x+gw/2,yy,p,'dg-ink',12.5,500))
ny=gy+gh+16
B.append(f'<rect x="24" y="{ny}" width="712" height="40" rx="8" class="dg-box" stroke-width="1.25"/>')
B.append(text(380,ny+25,'Notificaciones · transversal a todos los dominios','dg-ink',12.5,500))
B.append(legend(ny+70,'Acento: los módulos que recorre una compra, del marketplace al QR. Dependencias completas en la tabla 5.1.'))
_record('19-componentes', svg(m,ny+86,'Veintiún módulos en cuatro dominios dentro del monolito',''.join(B)))

# ---------- 11. Despliegue ----------
m='dep'; B=[]
B.append(band(200,72,360,84,'CLIENTES',214,92))
B.append(box(290,128,150,36,'Teléfonos',(),'person',rx=18)); B.append(box(470,128,150,36,'Navegadores',(),'person',rx=18))
B.append(elbow([(290,146),(290,160),(370,160),(370,184)],m)); B.append(elbow([(470,146),(470,160),(390,160),(390,184)],m))
B.append(box(380,206,200,44,'CDN + WAF'))
B.append(band(24,252,712,392,'NUBE · REGIÓN PRINCIPAL',40,274))
B.append(path('M380 228V288',m))
B.append(box(380,310,200,44,'Balanceador'))
B.append(band(40,348,680,96,'CÓMPUTO SIN ESTADO',54,368))
B.append(elbow([(330,332),(330,352),(220,352),(220,380)],m)); B.append(path('M380 332V380',m))
for x,n,l in [(220,'API × N',['réplicas']),(380,'Validación × N',['réplicas']),(540,'Workers × N',['réplicas'])]:
    B.append(box(x,406,148,52,n,l))
B.append(band(40,460,680,168,'SERVICIOS GESTIONADOS',54,480))
for x in (220,380,540): B.append(path(f'M{x} 432V492',m))
sa=[(220,'PostgreSQL',['primario + réplica'],'acc'),(380,'Redis',['caché y cupos'],'box'),(540,'Cola',['mensajes'],'box')]
sb=[(220,'Objetos',['flyers · CDN']),(380,'Bóveda',['cifrada con KMS']),(540,'Analítica',['réplica columnar'])]
for x,n,l,k in sa: B.append(store(x,518,148,52,n,l,k))
for x,n,l in sb: B.append(store(x,590,148,52,n,l))
B.append(legend(668,'La API también usa Redis, Objetos y la Bóveda; PostgreSQL alimenta la base analítica.'))
_record('19-despliegue', svg(m,684,'Todo corre en servicios gestionados detrás de una CDN',''.join(B)))

OUT_DIR = os.path.dirname(os.path.abspath(__file__))
SHIPPED = ('19-contexto', '19-contenedores')
targets = list(out.keys()) if '--all' in sys.argv else list(SHIPPED)
for k in targets:
    with open(os.path.join(OUT_DIR, k + '.svg'), 'w', encoding='utf-8') as f:
        f.write(out[k])
if warn_by_diagram:
    for k, ws in warn_by_diagram.items():
        for w in ws:
            print(f'[{k}] {w}')
else:
    print('sin avisos')

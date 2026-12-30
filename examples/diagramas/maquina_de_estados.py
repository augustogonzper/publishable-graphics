# -*- coding: utf-8 -*-
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "..", "scripts"))
from diagram_lib import *
import diagram_lib as lib
reset_warnings()
m='est'; B=[]
# rutas superiores
B.append(elbow([(108,222),(108,76),(684,76),(684,118)],m)); B.append(edge_label(400,68,'cancelación o posposición'))
B.append(elbow([(124,222),(124,98),(502,98),(502,222)],m)); B.append(edge_label(320,90,'la firma para sí'))
# transferencia pendiente
B.append(path('M164 222V174',m)); B.append(path('M184 174V222',m)); B.append(path('M320 174V222',m))
# fila principal
B.append(start_dot(40,246)); B.append(path('M46 246H96',m))
B.append(text(24,214,'compra','dg-quiet',11,400,'start')); B.append(text(24,228,'o regalo','dg-quiet',11,400,'start'))
B.append(path('M212 246H288',m)); B.append(edge_label(250,237,'asigna'))
B.append(path('M404 246H462',m)); B.append(edge_label(433,237,'reclama'))
B.append(elbow([(558,222),(558,142),(632,142)],m))
B.append(path('M578 246H632',m)); B.append(edge_label(605,237,'sin uso'))
# retornos
B.append(elbow([(330,270),(330,298),(176,298),(176,270)],m,dashed=True)); B.append(edge_label(253,314,'revoca'))
B.append(elbow([(484,270),(484,326),(130,326),(130,270)],m,dashed=True)); B.append(edge_label(315,343,'revoca o cede (hasta 24 h antes)'))
B.append(path('M522 270V346',m)); B.append(edge_label(514,336,'valida en puerta','end'))
B.append(path('M560 346V270',m)); B.append(edge_label(568,312,'nuevo día','start'))
# nodos
B.append(box(250,148,196,52,'Transferencia pendiente',['sin cuenta; vence en 72 h']))
B.append(box(154,246,116,48,'En blanco'))
B.append(box(346,246,116,48,'Asignada'))
B.append(box(520,246,116,48,'Firmada',(),'acc'))
B.append(final_box(684,142,104,48,'Reembolsada'))
B.append(final_box(684,246,104,48,'Inválida'))
B.append(final_box(541,370,112,48,'Validada'))
B.append(legend(424,['Doble borde: estado final','Línea punteada: vuelve a quedar en blanco','Acento: lista para entrar']))
out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'maquina-de-estados.svg')
with open(out_path,'w',encoding='utf-8') as f:
    f.write(svg(m,440,'Una entrada solo entra al evento si llega firmada a la puerta',''.join(B)))
print('\n'.join(lib.warnings) or 'sin avisos')

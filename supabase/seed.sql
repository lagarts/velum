-- Datos iniciales de Velum (productos y configuración). Ejecutalo UNA vez, después de schema.sql.
insert into public.store_settings (id, settings, pickup, zones) values
 (1, '{"storeName": "Velum", "whatsapp": "3415418559", "payInfo": "Alis si hces transferencia tenes 20%de desc", "payLink": ""}'::jsonb, '{"enabled": true, "address": "Mitre 857"}'::jsonb, '[{"name": "Funes", "cost": 5000}, {"name": "Roldan", "cost": 6000}, {"name": "Rosaroo", "cost": 5000}]'::jsonb)
on conflict (id) do nothing;

insert into public.products (id, cat, type, chain, name, price, off, description, img, try_img, cut, ar, bail, sort) values
('c1','collares','solitario','cable','Solitario Luna',32900,20,'Una piedra central con engarce de garras. Clásico para todos los días.','',null,false,null,null,0),
('c2','collares','corazon','fine','Corazón Aurora',36900,0,'Piedra en forma de corazón sobre cadena fina.','',null,false,null,null,1),
('c3','collares','gota','ball','Gota Rocío',34900,20,'Piedra en gota con cadena de bolitas.','',null,false,null,null,2),
('c4','collares','barra','cable','Barra Alba',29900,0,'Barra horizontal con cinco piedras pequeñas.','',null,false,null,null,3),
('c5','collares','trio','fine','Trío Estela',41900,0,'Tres piedras en línea, una central más grande.','',null,false,null,null,4),
('p1','pulseras','tennis',null,'Riviera Clásica',52900,20,'Fila continua de piedras redondas del mismo tamaño.','',null,false,null,null,5),
('p2','pulseras','riviera',null,'Riviera Degradé',58900,0,'Piedras que crecen hacia el centro de la muñeca.','',null,false,null,null,6),
('p3','pulseras','cadena',null,'Cadena Corazón',31900,0,'Cadena delicada con un corazón de piedra al frente.','',null,false,null,null,7),
('p4','pulseras','brazalete',null,'Brazalete Luna',46900,0,'Brazalete liso con un tramo de brillos al frente.','',null,false,null,null,8),
('p5','pulseras','baguette',null,'Baguette Nova',54900,0,'Piedras rectangulares en fila, de estilo geométrico.','',null,false,null,null,9),
('p6','pulseras','perlas',null,'Perlas Marea',39900,0,'Perlas lisas en hilo plateado.','',null,false,null,null,10),
('r1','anillos','banda',null,'Anillo Espiral',29900,0,'Cuatro aros con esferas pulidas, en forma de espiral.','/assets/products/r1.webp',null,true,'1.1145510835913313',null,11),
('r2','anillos','banda',null,'Anillo Corazón',29900,20,'Corazón liso y pulido, con mucho volumen.','/assets/products/r2.webp',null,true,'0.673',null,12),
('r3','anillos','banda',null,'Anillo Geométrico',29900,0,'Triple banda con un detalle geométrico al frente.','/assets/products/r3.webp',null,true,'0.71',null,13),
('r4','anillos','banda',null,'Anillo Mariposa',29900,0,'Diseño calado y abierto, con aire de mariposa.','/assets/products/r4.webp',null,true,'0.927',null,14),
('r5','anillos','banda',null,'Anillo Cruz',29900,20,'Banda acanalada con dos tiras que se cruzan.','/assets/products/r5.webp',null,true,'0.667',null,15),
('r6','anillos','banda',null,'Anillo Hojas',29900,0,'Ramita de hojas calada que envuelve el dedo.','/assets/products/r6.webp',null,true,'1.096',null,16),
('r7','anillos','banda',null,'Anillo Estrella de Mar',29900,0,'Banda calada con una estrella de mar en relieve.','/assets/products/r7.webp',null,true,'0.881',null,17),
('r8','anillos','banda',null,'Anillo Hojas II',29900,0,'Ramita de hojas calada, segunda foto del modelo.','/assets/products/r8.webp',null,true,'1.106',null,18),
('r9','collares','solitario','cable','Collar Cereza',50999,20,'Collar de plata con dije de cerezas: corazones de circonia y hojas con micro pavé.','/assets/products/r9.webp','/assets/products/r9-try.webp',true,'1.1450381679389312','[0.49968533668974197, 0.7971204810852387]'::jsonb,19)
on conflict (id) do nothing;

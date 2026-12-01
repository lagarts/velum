# Velum · puesta en marcha (GitHub + Supabase + Vercel)

La página es estática (no hay que compilar nada). Los datos (productos, precios, descuentos, envíos, pedidos y fotos) viven en Supabase.
Mientras `config.js` esté vacío, la página funciona en **modo demo** con los datos de `data/seed.json` (no guarda cambios).

## 1) Supabase (la base de datos)
1. En supabase.com → **New project** (nombre: velum, región: South America / São Paulo si está disponible). Guardá la contraseña de la base.
2. Entrá a **SQL Editor → New query**, pegá TODO el contenido de `supabase/schema.sql` y tocá **Run**.
3. Nueva consulta, pegá `supabase/seed.sql` y **Run** (carga tus 19 productos, envíos y configuración actuales).
4. **Authentication → Users → Add user → Create new user**: tu email y una contraseña fuerte (tildá "Auto Confirm User"). Esa es tu cuenta de admin.
5. Nueva consulta con `supabase/make_admin.sql` (cambiá `TU_EMAIL@ejemplo.com` por el mismo email) y **Run**.
6. **Project Settings → API**: copiá **Project URL** y la clave **anon public**.
7. Abrí `config.js` y pegalas entre las comillas:
   ```js
   window.VELUM_CONFIG = { supabaseUrl: "https://xxxx.supabase.co", supabaseAnonKey: "eyJ..." };
   ```
   (La clave anon es pública por diseño. NUNCA pegues acá la `service_role`.)

## 2) GitHub
1. Creá un repositorio nuevo (ej. `velum-web`), privado o público.
2. Subí todo el contenido de esta carpeta (en la web de GitHub: *Add file → Upload files*, o con git):
   ```bash
   git init && git add . && git commit -m "Velum" && git branch -M main
   git remote add origin https://github.com/TU_USUARIO/velum-web.git && git push -u origin main
   ```

## 3) Vercel
1. vercel.com → **Add New → Project** → importá el repo `velum-web`.
2. Framework Preset: **Other**. Build Command: vacío. Output Directory: vacío (raíz). **Deploy**.
3. Te da un link `velum-web.vercel.app`. Para tu dominio: **Settings → Domains → Add**.
4. Cada cambio que subas a GitHub se publica solo.

## 4) Probar antes de avisar a los clientes
- Abrí el link desde un celular: elegí una categoría, probá una joya, agregala al canasto y hacé un pedido de prueba.
- Tocá **Admin** (arriba a la derecha), entrá con tu email y contraseña: cambiá un precio, agregá/quitá un descuento, subí una foto y tocá **Guardar cambios**.
- En **Admin → Pedidos** tiene que aparecer el pedido de prueba. Borralo desde Supabase (Table editor → orders) o dejalo marcado como entregado.
- En **Admin → Envíos y pago** revisá: WhatsApp (con código de país, ej. 5493415418559), dirección de retiro, zonas de envío y el texto de "Datos para pagar". Ahora dice "Alis si hces transferencia tenes 20%de desc": conviene corregirlo.

## Cómo funciona la seguridad
- Cualquiera puede **ver** productos y **crear un pedido**. Solo las cuentas que estén en la tabla `admins` pueden **modificar** productos, configuración, fotos y **ver pedidos** (reglas RLS en `schema.sql`).
- El login del Admin es el login real de Supabase (ya no hay contraseña escrita en la página).

## Notas
- Los pagos siguen siendo por WhatsApp + transferencia (o "Link de pago online" si pegás un link de Mercado Pago en Envíos y pago). Un cobro con tarjeta dentro de la página requiere agregar Mercado Pago Checkout (función serverless en Vercel): se puede sumar después.
- La prueba virtual con foto solo está pensada para los productos que ya la tienen; las fotos nuevas que subas desde el Admin se ven como foto redonda en la cinta.
- Supabase gratis pausa proyectos sin uso por 7 días: si la tienda tiene visitas no pasa, pero conviene entrar de vez en cuando.

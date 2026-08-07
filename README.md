# Josefina

## 1. Crear el proyecto en Supabase
1. Andá a https://supabase.com, creá una cuenta y un proyecto nuevo.
2. En el proyecto, abrí **SQL Editor** y pegá el contenido de `supabase/schema.sql`. Ejecutalo. Esto crea la tabla `josefina_data` con seguridad por fila (cada usuario solo ve sus propios datos).
3. En **Project Settings → API**, copiá:
   - **Project URL** → va en `VITE_SUPABASE_URL`
   - **anon public key** → va en `VITE_SUPABASE_ANON_KEY`
4. (Opcional) En **Authentication → Providers → Email**, podés desactivar "Confirm email" si no querés que pida confirmar el correo antes de entrar.

## 2. Configurar el proyecto localmente
```bash
cp .env.example .env
# editá .env y pegá tu URL y tu anon key
npm install
npm run dev
```
Abrí el link que te muestra la terminal (por lo general http://localhost:5173), creá tu cuenta con email y contraseña, y ya podés usar Josefina.

## 3. Desplegar en Netlify
1. Subí esta carpeta a un repositorio de GitHub (o usá `netlify deploy` desde la CLI).
2. En Netlify: **Add new site → Import an existing project**, elegí el repo.
3. Build command: `npm run build` · Publish directory: `dist` (ya viene configurado en `netlify.toml`).
4. En **Site settings → Environment variables**, agregá `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` con los mismos valores que en tu `.env`.
5. Deploy. Listo — entrás con tu cuenta desde el celular y desde la compu, y los datos están sincronizados porque viven en Supabase, no en el navegador.

## Notas
- La autenticación es simple (email + contraseña) porque Josefina es de uso personal. Si preferís "magic link" (sin contraseña) es un cambio chico en `src/Auth.tsx`.
- Los datos se agrupan en 6 "paquetes" (Home, Bienestar, Finanzas, Wishlist, Contenido, Notas) guardados como JSON en la tabla `josefina_data`, para no hacer una consulta por cada campito. Cada cambio se guarda solo, con un pequeño retraso (700ms) para no saturar de escrituras.
- El proyecto usa TypeScript pero con tipado permisivo (`strict: false`) porque se migró desde una versión JS — si en algún momento querés tipar todo en serio, es un buen próximo paso.

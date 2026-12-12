# ZORRO · espacio de juego

Una hoja en blanco para jugar entre amigos: escribir, subir fotos, dibujar y hacer collage a partir de disparadores. Cada uno elige si lo que hace se publica en la portada o queda solo para el grupo.

- `/` es la portada pública: el manifiesto y lo que se publicó.
- `/entrar` es el ingreso: elegís tu nombre y ponés tu clave.
- `/juego` es el espacio de juego: el disparador, los cuatro botones para jugar y el mural con lo de todos.

## Ponerlo en marcha (una sola vez)

### 1. Instalar

En la Terminal, dentro de la carpeta del proyecto:

```bash
npm install
```

### 2. Supabase: base de datos, usuarios y fotos

1. Creá una cuenta en [supabase.com](https://supabase.com) y un proyecto nuevo (el plan gratis alcanza).
2. Andá a **SQL Editor → New query**, pegá todo `supabase/esquema.sql` y apretá **Run**.
3. En **Authentication → Sign In / Providers → Email**, apagá **Allow new users to sign up**, así nadie de afuera se puede registrar.
4. En **Authentication → Users → Add user → Create new user**, creá los cinco usuarios con **Auto Confirm User** tildado:

   | Persona  | Email                     |
   | -------- | ------------------------- |
   | Miguel   | miguel@revistazorro.ar    |
   | Jeremías | jeremias@revistazorro.ar  |
   | Herminia | herminia@revistazorro.ar  |
   | Karina   | karina@revistazorro.ar    |
   | Clara    | clara@revistazorro.ar     |

   La clave de cada uno la elegís vos ahí mismo. Los emails no tienen que existir de verdad: solo sirven para identificar a cada usuario. Ellos nunca los ven, porque entran tocando su nombre.

5. De vuelta en el **SQL Editor**, corré las líneas de colores que están al final de `esquema.sql` (sacales el `--` de adelante). Para que aparezca "Jeremías" con tilde:

   ```sql
   update public.perfiles set nombre = 'Jeremías' where usuario = 'jeremias';
   ```

6. En **Project Settings → API** copiá la **Project URL** y la clave **anon / publishable**.

### 3. Unsplash: buscador de fotos

En [unsplash.com/developers](https://unsplash.com/developers) creá una aplicación y copiá la **Access Key**. En modo demo permite 50 búsquedas por hora, que para cinco personas sobra.

### 4. Claves

Copiá `env.ejemplo.txt` como `.env.local` y completá los tres valores.

### 5. Probar

```bash
npm run dev
```

y abrí http://localhost:3000.

## Publicarlo en revistazorro.ar

El sitio ya está en Vercel, conectado a GitHub. Antes de subir el código:

1. En Vercel → el proyecto → **Settings → Environment Variables**, cargá las mismas tres variables de `.env.local`.
2. Hacé el commit y el push a `main`. Vercel lo publica solo.

## Cosas para saber

- Las fotos y los dibujos se guardan con nombres al azar. Aunque no estén publicados, alguien con el link exacto de una imagen podría verla (nadie más tiene forma de encontrarlas).
- Cada uno puede borrar y publicar o despublicar solo lo suyo.
- Cualquiera del grupo puede proponer disparadores desde el espacio de juego.
- La revista horizontal anterior (Edición 01) sigue guardada en `src/app/journal-content.tsx`.

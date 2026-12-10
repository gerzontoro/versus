# Versus

¿No te decides? Pon tus opciones a competir de a dos, comparte el link y mira el ranking moverse en vivo. Sin registro.

**Demo:** https://versus-blue.vercel.app/

Hecho en el Supabase Builder Day Santiago.

## Cómo usa Supabase

- **Postgres:** crear y votar pasan por funciones (`create_versus`, `cast_vote`) que calculan puntaje Elo (parte en 1000, K = 32).
- **RLS:** lectura pública; el navegador no puede escribir puntajes. Un voto por persona y por duelo.
- **Auth:** sesión anónima, creada recién al votar o crear.
- **Realtime:** el ranking se actualiza solo.

## Desarrollo

React + Vite + TypeScript, desplegado en Vercel.

```sh
npm install
npm run dev
npm test
```

El esquema está en `supabase/migrations` y las pruebas SQL en `supabase/tests`. En Supabase Auth deben estar activos los registros nuevos y las sesiones anónimas.

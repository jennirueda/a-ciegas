# A Ciegas

Un juego para dar visibilidad a la discapacidad visual. Cruza una calle de la Ciudad de México con cataratas, glaucoma, degeneración macular o ceguera total; después rediseña la calle y vuelve a cruzarla. **El problema no es no ver: es cómo está hecha la ciudad.**

Se juega solo o en pareja: un Guía ve el mapa desde otro celular y manda indicaciones de voz. También tiene controles de teclado, ecos con dirección y voz.

- **Supabase Database + RLS:** guarda cada cruce y su compromiso.
- **Supabase Realtime (Postgres Changes):** muro y contadores en vivo.
- **Supabase Realtime (Broadcast):** modo pareja.
- Three.js, sin build. Hecho con Claude Code en el Supabase Builder Day CDMX 2026.

## Correr

1. Ejecuta `supabase.sql` en tu proyecto y pon la URL y la clave publicable en `config.js`.
2. `python -m http.server 5178`

Es una aproximación: unos minutos no equivalen a vivir con una discapacidad visual.

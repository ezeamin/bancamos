# Bancamos

Juego para la mesa: sale una frase, cada uno vota desde su celular si la banca o no, y a los 10 segundos (o cuando votaron todos) se revela el porcentaje y quién votó qué.

**Estado:** propuesta de diseño en revisión. Todavía no hay código de la app.

- [Propuesta de diseño y técnica (PDF)](docs/design/bancamos-propuesta.pdf)
- [Las 300 cartas](content/cartas.json)

## Stack previsto

Next.js en Cloud Run (escala a cero), Firestore para las cartas y las salas activas, Firebase Auth en modo anónimo (se juega como invitado, sin cuenta), Terraform y GitHub Actions.

## Regenerar el PDF

```bash
node docs/design/src/build.mjs
```

Necesita Google Chrome y conexión para bajar la tipografía.

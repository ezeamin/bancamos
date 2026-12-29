# Bancamos

Juego para la mesa: sale una frase, cada uno vota desde su celular si la banca o no, y a los 10 segundos (o cuando votaron todos) se revela el porcentaje y quién votó qué. A las 10 cartas termina y cada uno ve cuánto coincidió con los demás.

Se juega como invitado: solo hace falta un nombre. Pensado para el celular.

- [Las 300 cartas](content/cartas.json)
- [Propuesta de diseño (PDF)](docs/design/bancamos-propuesta.pdf)
- [Infraestructura y deploy](docs/DEPLOY.md)

## Correrlo en tu máquina

Necesita Node 22 o más nuevo, pnpm y Java 21 (lo usan los emuladores de Firebase).

```bash
pnpm install
pnpm dev
```

Abre `http://localhost:3000` con Firestore y Auth emulados. No toca la nube.

## Stack

Next.js en Cloud Run (escala a cero), Firestore para las cartas y las salas activas, Identity Platform en modo anónimo, Terraform y GitHub Actions.

Los efectos de vidrio son de [Liquid Glass](THIRD_PARTY.md) (MIT).

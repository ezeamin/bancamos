/** So nobody takes a test deployment for the real game. */
export function DebugStrip() {
  return (
    <p className="debug-strip" role="note">
      Modo de prueba: jugadores y frases de mentira
    </p>
  );
}

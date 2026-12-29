/** An error the player can act on; its message is UI copy. */
export class GameError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status = 409,
  ) {
    super(message);
  }
}

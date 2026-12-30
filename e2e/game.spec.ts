import { expect, test, type Browser, type Page } from "@playwright/test";

const DEBUG_URL = "http://localhost:3101";
const SHOTS = process.env.SHOTS; // a folder: saves a picture of each moment
/** Waits for the animation to reach the moment, then saves it. Does nothing without SHOTS. */
const shot = async (page: Page, name: string, after = 0) => {
  if (!SHOTS) return;
  await page.waitForTimeout(after);
  await page.screenshot({ path: `${SHOTS}/${name}.png` });
};

/** Each player is a separate phone: its own storage and guest identity. */
async function phone(browser: Browser) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    locale: "es-AR",
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => {
    throw e;
  });
  return page;
}

const vote = (page: Page, side: "Banco" | "No banco") =>
  page.getByRole("radio", { name: side, exact: true }).click();

test("a whole game: join, vote, reveal, ten rounds, results and rematch", async ({ browser }) => {
  const [caro, nico, juli] = [await phone(browser), await phone(browser), await phone(browser)];

  await caro.goto("/");
  await caro.getByLabel("Tu nombre").fill("Caro");
  await shot(caro, "01-home", 900);
  await caro.getByRole("button", { name: "Crear sala" }).click();
  await caro.getByLabel("Código de 4 dígitos").fill("0000");
  await caro.getByRole("button", { name: "Continuar" }).click();
  await caro.getByRole("button", { name: "Clásico" }).click();
  await expect(caro.getByRole("checkbox")).toHaveCount(11);
  await shot(caro, "02-decks", 500);
  await caro.getByRole("button", { name: "Crear sala" }).click();
  await caro.waitForURL(/\/sala\/[A-Z]{4}$/);
  const code = caro.url().slice(-4);
  await expect(caro.getByRole("button", { name: "Falta al menos una persona" })).toBeDisabled();

  // one by link, one by code
  await nico.goto(`/sala/${code}`);
  await nico.getByLabel("Tu nombre").fill("caro");
  await nico.getByRole("button", { name: "Entrar" }).click();
  await expect(nico.getByText("Ya hay alguien con ese nombre")).toBeVisible();
  await nico.getByLabel("Tu nombre").fill("Nico");
  await shot(nico, "03-join");
  await nico.getByRole("button", { name: "Entrar" }).click();
  await juli.goto("/");
  await juli.getByLabel("Tu nombre").fill("Juli");
  await juli.getByRole("button", { name: "Unirme" }).click();
  await juli.getByLabel("Código de la sala").fill(code.toLowerCase());
  await juli.getByRole("button", { name: "Entrar" }).click();

  await expect(caro.getByRole("button", { name: "Empezar con 3 jugadores" })).toBeEnabled();
  await shot(caro, "04-lobby", 700);
  await caro.getByRole("button", { name: "Empezar con 3 jugadores" }).click();

  const phones = [caro, nico, juli];
  for (let round = 1; round <= 10; round++) {
    for (const p of phones) await expect(p.getByText(`Carta ${round} de 10`)).toBeVisible();
    if (round === 1) {
      await shot(caro, "05-voting", 1400);
      await vote(caro, "Banco");
      await shot(caro, "06-vote-burst", 180);
      await shot(caro, "07-voted", 900);
      await expect(nico.getByText("Votaron 1 de 3")).toBeVisible();
      await vote(caro, "No banco");
      await shot(caro, "08-voted-no", 1000);
      await vote(caro, "Banco");
      await vote(nico, "Banco");
      // Juli lets the clock run out: it bounces and the table reveals by itself
      await expect(caro.locator("[data-bounce]").first()).toBeVisible();
      await shot(caro, "09-hurry", 150);
      await expect(juli.locator(".half.yes")).toBeVisible();
      for (const [i, ms] of [150, 500, 700, 900, 700].entries()) {
        await shot(caro, `10-reveal-${i}`, ms);
      }
      await expect(caro.getByText("Juli no llegó a votar")).toBeVisible();
      // reloading in the middle keeps the seat
      await nico.reload();
      await expect(nico.locator(".chip.me")).toBeVisible();
    } else {
      await vote(caro, "Banco");
      await vote(nico, round % 2 ? "Banco" : "No banco");
      await vote(juli, round === 5 ? "Banco" : round % 2 ? "No banco" : "Banco");
      if (round === 2) {
        await expect(nico.locator(".verdict")).toContainText("Vos contra todos");
        await shot(nico, "11-alone", 350);
        await expect(caro.locator(".recap")).toContainText("Con la mayoría");
      }
      if (round === 5) {
        await expect(caro.locator(".verdict")).toContainText("Mesa unánime");
        await shot(caro, "12-unanimous", 350);
      }
    }
    await caro
      .getByRole("button", { name: round === 10 ? "Ver resultados" : "Siguiente carta" })
      .click();
  }

  // Caro banked all ten; Nico matched her on 1 (Juli absent), 3, 5, 7 and 9: 5 of 10.
  // Juli matched on 2, 4, 5, 6, 8 and 10: 6 of 9.
  for (const p of phones) await expect(p.getByText("Coincidiste con la mesa")).toBeVisible();
  await expect(caro.getByRole("heading", { name: "58%" })).toBeVisible();
  await caro.waitForTimeout(3300);
  await expect(caro.locator(".duo-card.best")).toContainText("Juli");
  await expect(caro.locator(".duo-card.best")).toContainText("67%");
  await expect(caro.locator(".duo-card.worst")).toContainText("50%");
  await shot(caro, "13-summary");
  expect(await caro.locator(".scroll").evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);

  await caro.getByRole("button", { name: "Jugar otra vez" }).click();
  await expect(caro.getByRole("button", { name: "Empezar con 3 jugadores" })).toBeEnabled();
  await expect(juli.getByText("Esperando que Caro arranque")).toBeVisible();

  // the results screen is still fading out
  await expect(caro.locator("main")).toHaveCount(1);

  // the host removes someone, then closes the room for everybody
  await caro.getByRole("button", { name: "Abrir el menú de la sala" }).click();
  await caro.getByRole("button", { name: "Sacar" }).last().click();
  await shot(caro, "14-menu", 500);
  await caro.getByRole("button", { name: "¿Seguro?" }).click();
  await expect(juli.getByText("Te sacaron de la sala")).toBeVisible();
  await caro.getByRole("button", { name: "Terminar la sala" }).click();
  await caro.getByRole("button", { name: "¿Seguro? Se cierra para todos" }).click();
  await expect(nico.getByText("La sala terminó")).toBeVisible();
});

test("test mode: one phone against simulated players", async ({ browser }) => {
  const caro = await phone(browser);
  await caro.goto(DEBUG_URL);
  await expect(caro.getByText("Modo de prueba")).toBeVisible();
  await caro.getByLabel("Tu nombre").fill("Caro");
  await caro.getByRole("button", { name: "Crear sala" }).click();
  await caro.getByLabel("Código de 4 dígitos").fill("0000");
  await caro.getByRole("button", { name: "Continuar" }).click();
  await caro.getByRole("button", { name: "Clásico" }).click();
  await expect(caro.getByRole("checkbox")).toHaveCount(11);
  await caro.getByRole("button", { name: "Crear sala" }).click();
  await shot(caro, "20-debug-lobby", 2500);
  await caro.getByRole("button", { name: "Empezar con 6 jugadores" }).click();
  for (const round of [1, 2]) {
    await expect(caro.getByText(`Carta ${round} de 10`)).toBeVisible();
    await vote(caro, "Banco");
    await shot(caro, `21-debug-voting-${round}`, 1500);
    await expect(caro.locator(".half.yes")).toBeVisible();
    await expect(caro.locator(".whos, .half").getByText(/ bot$/).first()).toBeVisible();
    await shot(caro, `22-debug-reveal-${round}`, 3500);
    await caro.getByRole("button", { name: "Siguiente carta" }).click();
  }
});

test("the table moves on when the live connection stalls, and it sounds", async ({
  browser,
  browserName,
}) => {
  test.skip(
    browserName !== "webkit",
    "Chromium streams updates: the request in flight cannot stall",
  );
  const caro = await phone(browser);
  await caro.addInitScript(() => {
    const w = window as unknown as { notes: string[] };
    w.notes = [];
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when) {
      w.notes.push(this.context.state);
      start.call(this, when);
    };
  });
  await caro.goto(DEBUG_URL);
  await caro.getByLabel("Tu nombre").fill("Caro");
  await caro.getByRole("button", { name: "Crear sala" }).click();
  await caro.getByLabel("Código de 4 dígitos").fill("0000");
  await caro.getByRole("button", { name: "Continuar" }).click();
  await caro.getByRole("button", { name: "Clásico" }).click();
  await expect(caro.getByRole("checkbox")).toHaveCount(11);
  await caro.getByRole("button", { name: "Crear sala" }).click();
  await caro.getByRole("button", { name: "Empezar con 6 jugadores" }).click();
  await vote(caro, "No banco");
  await caro.route(/Firestore\/Listen/, () => {}); // never answers
  await expect(caro.locator(".half.no")).toBeVisible({ timeout: 16_000 });

  // the connection comes back by itself
  await caro.unroute(/Firestore\/Listen/);
  await caro.getByRole("button", { name: "Siguiente carta" }).click();
  await expect(caro.getByText("Carta 2 de 10")).toBeVisible({ timeout: 45_000 });
  const notes = await caro.evaluate(() => (window as unknown as { notes: string[] }).notes);
  expect(notes.length).toBeGreaterThan(5);
  expect(notes.at(-1)).toBe("running");
});

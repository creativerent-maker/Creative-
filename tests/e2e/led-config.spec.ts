import { describe, it, expect, afterAll } from 'vitest';
import { getBrowser, closeBrowser, PREVIEW, PROD } from './helpers';
afterAll(closeBrowser);

const URL = PREVIEW + '/servicios/pantallas-led/';
async function open(u = URL) {
  const page = await (await getBrowser()).newPage();
  await page.goto(u);
  return page;
}

describe('LED screen configurator', () => {
  it('shows on the LED screens page and not on other services', async () => {
    const page = await open();
    expect(await page.locator('#configurador h2').innerText()).toBe('Configura tu pantalla LED');
    await page.goto(PREVIEW + '/servicios/mapping/');
    expect(await page.locator('#configurador').count()).toBe(0);
    await page.close();
  });

  it('snaps typed sizes to whole cabinets and updates the result', async () => {
    const page = await open();
    await page.fill('#led-ancho', '400');
    await page.fill('#led-alto', '225');
    await page.locator('#led-alto').dispatchEvent('change');
    const out = await page.locator('#led-resultado').innerText();
    expect(out).toContain('4,00 × 2,50 m');
    expect(out).toContain('1.536 × 960 px');
    expect(out).toContain('40 módulos');
    expect(out).toContain('HD');
    // persona de referencia: silueta de 1,75 m a la misma escala que la pantalla (2,5 m de alto)
    const [person, panel] = await Promise.all([
      page.locator('#led-dibujo [data-part="persona"]').evaluate((e) => { const el = e as SVGGraphicsElement; return 350 * el.transform.baseVal.consolidate()!.matrix.d; }),
      page.locator('#led-dibujo .panel').first().evaluate((e) => (e as SVGGraphicsElement).getBBox().height),
    ]);
    expect(person / panel).toBeGreaterThan(1.74 / 2.5);
    expect(person / panel).toBeLessThan(1.76 / 2.5);
    await page.close();
  });

  it('column and row buttons fine-tune the size', async () => {
    const page = await open();
    await page.fill('#led-ancho', '400'); await page.fill('#led-alto', '250'); await page.locator('#led-alto').dispatchEvent('change');
    await page.click('#led-cols-mas');
    await page.click('#led-filas-menos');
    expect(await page.locator('#led-resultado').innerText()).toContain('4,50 × 2,00 m');
    await page.close();
  });

  it('outdoor shows the LX 3.9 and hides the corner option', async () => {
    const page = await open();
    await page.click('button[data-entorno="exterior"]');
    expect(await page.locator('#led-resultado').innerText()).toContain('T-Rent LX 3,9');
    expect(await page.locator('#led-forma').isVisible()).toBe(false);
    await page.close();
  });

  async function corner(page: import('playwright').Page, lado: string) {
    await page.fill('#led-ancho', '300'); await page.fill('#led-alto', '200'); await page.locator('#led-alto').dispatchEvent('change');
    await page.click(`button[data-esquina="${lado}"]`);
    await page.fill('#led-ladob', '100'); await page.locator('#led-ladob').dispatchEvent('change');
    return page.locator('#led-resultado').innerText();
  }
  const box = (page: import('playwright').Page, sel: string) => page.locator(sel).first().evaluate((e) => { const b = (e as SVGGraphicsElement).getBBox(); return { x: b.x, width: b.width }; });

  it('asks for VR corners: none, left, right or both (none by default)', async () => {
    const page = await open();
    const opts = await page.locator('#led-forma button[data-esquina]').evaluateAll((bs) => bs.map((b) => [b.getAttribute('data-esquina'), b.getAttribute('aria-pressed')]));
    expect(opts).toEqual([['ninguna', 'true'], ['izquierda', 'false'], ['derecha', 'false'], ['ambas', 'false']]);
    expect(await page.locator('#led-ladob').isVisible()).toBe(false);
    await page.close();
  });

  it('right corner adds one VR column to the right of the screen', async () => {
    const page = await open();
    const out = await corner(page, 'derecha');
    expect(out).toContain('4,25 × 2,00 m');
    expect(out).toContain('4 módulos de esquina');
    expect(await page.locator('#led-dibujo [data-part="esquina"]').count()).toBe(1);
    const [c, p] = [await box(page, '#led-dibujo [data-part="esquina"]'), await box(page, '#led-dibujo .panel')];
    expect(c.x).toBeGreaterThanOrEqual(p.x + p.width - 1);
    await page.close();
  });

  it('left corner adds one VR column to the left of the screen', async () => {
    const page = await open();
    const out = await corner(page, 'izquierda');
    expect(out).toContain('4,25 × 2,00 m');
    const [c, p] = [await box(page, '#led-dibujo [data-part="esquina"]'), await box(page, '#led-dibujo .panel')];
    expect(c.x + c.width).toBeLessThanOrEqual(p.x + 1);
    await page.close();
  });

  it('both corners add two VR columns and two side panels', async () => {
    const page = await open();
    const out = await corner(page, 'ambas');
    expect(out).toContain('5,50 × 2,00 m');
    expect(out).toContain('8 módulos de esquina');
    expect(out).toContain('Ambas');
    expect(await page.locator('#led-dibujo [data-part="esquina"]').count()).toBe(2);
    await page.close();
  });

  it('"Pedir presupuesto" carries the configuration into the contact form', async () => {
    const page = await open();
    await page.fill('#led-ancho', '400'); await page.fill('#led-alto', '225'); await page.locator('#led-alto').dispatchEvent('change');
    await Promise.all([page.waitForURL(/\/contacto\//), page.click('#led-presupuesto')]);
    const msg = await page.locator('textarea[name=mensaje]').inputValue();
    expect(msg).toContain('Traulux T-Rent MiniLED 2,6');
    expect(msg).toContain('4,00 × 2,50 m');
    await page.close();
  });

  it('is translated in Catalan and English', async () => {
    const page = await open(PREVIEW + '/ca/serveis/pantalles-led/');
    expect(await page.locator('#configurador h2').innerText()).toBe('Configura la teva pantalla LED');
    await page.goto(PREVIEW + '/en/services/led-screens/');
    expect(await page.locator('#configurador h2').innerText()).toBe('Configure your LED screen');
    await page.close();
  });
});

describe('service photo galleries', () => {
  it('each service shows photos right after the quote button (preview)', async () => {
    const page = await open(PREVIEW + '/servicios/mapping/');
    const g = page.locator('.service-gallery');
    expect(await g.count()).toBe(1);
    expect(await g.locator('li img').count()).toBeGreaterThanOrEqual(3);
    for (const alt of await g.locator('li img').evaluateAll((is) => is.map((i) => i.getAttribute('alt')))) expect(alt?.trim()).toBeTruthy();
    // justo después del bloque con el botón de presupuesto, antes de "Trabajos relacionados"
    const order = await page.evaluate(() => {
      const els = [...document.querySelectorAll('main .body, main .service-gallery, main h2')];
      return els.map((e) => (e.classList.contains('body') ? 'body' : e.classList.contains('service-gallery') ? 'gallery' : 'h2'));
    });
    expect(order.indexOf('gallery')).toBe(order.indexOf('body') + 1);
    await page.close();
  });

  it('clicking a photo opens it large and Escape closes it', async () => {
    const page = await open(PREVIEW + '/servicios/pantallas-led/');
    await page.locator('.service-gallery button').nth(1).click();
    const dlg = page.locator('dialog.lightbox');
    expect(await dlg.evaluate((d) => (d as HTMLDialogElement).open)).toBe(true);
    expect(await dlg.locator('img').getAttribute('src')).toBeTruthy();
    await page.keyboard.press('Escape');
    expect(await dlg.evaluate((d) => (d as HTMLDialogElement).open)).toBe(false);
    await page.close();
  });

  it('production build shows no example gallery photos', async () => {
    const page = await open(PROD + '/servicios/mapping/');
    expect(await page.locator('.service-gallery').count()).toBe(0);
    await page.close();
  });
});

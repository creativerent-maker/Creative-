import { describe, it, expect, afterAll } from 'vitest';
import { getBrowser, closeBrowser, PREVIEW } from './helpers';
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
    expect(await page.locator('#led-esquina').isVisible()).toBe(false);
    await page.close();
  });

  it('indoor corner screen adds the VR corner column', async () => {
    const page = await open();
    await page.fill('#led-ancho', '300'); await page.fill('#led-alto', '200'); await page.locator('#led-alto').dispatchEvent('change');
    await page.check('#led-esquina');
    await page.fill('#led-ladob', '100'); await page.locator('#led-ladob').dispatchEvent('change');
    const out = await page.locator('#led-resultado').innerText();
    expect(out).toContain('4,25 × 2,00 m');
    expect(out).toContain('4 módulos de esquina');
    expect(await page.locator('#led-dibujo [data-part="esquina"]').count()).toBe(1);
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

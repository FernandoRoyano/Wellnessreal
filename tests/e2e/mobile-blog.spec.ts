import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 375, height: 812 } })

test('el acceso y la primera pregunta caben en móvil', async ({ page }) => {
  await page.route('**/api/funnel/tiroides/event', route => route.fulfill({ status: 204 }))
  await page.goto('/')
  const enter = page.locator('main a[href="/comunidad/entrar"]').first()
  await expect(enter).toBeInViewport({ ratio: 1 })
  await enter.click()
  await expect(page.locator('#community-access input[type="email"]')).toBeInViewport({ ratio: 1 })
  await page.goto('/tiroides')
  const start = page.getByRole('button', { name: 'Empezar mi test' })
  await expect(start).toBeInViewport({ ratio: 1 })
  await start.click()
  await expect(page.getByTestId('thyroid-option').last()).toBeInViewport({ ratio: 1 })
  await expect(page.locator('a.fixed[href="#test"]')).toHaveCount(0)
})

test('búsqueda, categoría e índice del blog', async ({ page }) => {
  await page.goto('/blog?pagina=2')
  await page.getByRole('searchbox').fill('tiroides')
  await page.getByRole('button', { name: 'Buscar', exact: true }).click()
  await expect(page).toHaveURL(/\/blog\?q=tiroides$/)
  await page.getByRole('button', { name: /Filtrar:/ }).click()
  await page.getByRole('button', { name: 'Tiroides y entrenamiento', exact: true }).click()
  await expect(page).toHaveURL(/categoria=.+&q=tiroides/)
  await expect(page.locator('main article').first()).toBeVisible()
  await page.getByText('Limpiar búsqueda').click()
  await expect(page).toHaveURL(/\/blog\?categoria=[^&]+$/)
  await page.goto('/blog/cansancio-e-hipotiroidismo')
  await page.getByText('En este artículo', { exact: true }).first().click()
  await page.locator('a[href^="#wr-apartado-"]:visible').last().click()
  await expect(page.locator(':target h2').first()).toBeInViewport()
  await page.getByLabel('Leer con fondo claro').check()
  await expect(page.locator('.reading-area')).toHaveCSS('background-color', 'rgb(250, 246, 239)')
  await expect(page.locator('.markdown-content p').first()).toHaveCSS('color', 'rgb(22, 18, 43)')
  await page.reload()
  await expect(page.getByLabel('Leer con fondo claro')).toBeChecked()
  await page.goto('/blog/tsh-alta-t4-libre-normal')
  await expect(page.getByLabel('Leer con fondo claro')).toBeChecked()
  await page.getByLabel('Leer con fondo claro').uncheck()
  await page.reload()
  await expect(page.locator('.reading-area')).toHaveCSS('background-color', 'rgb(22, 18, 43)')
})

test('la portada de cada tarjeta abre el artículo con un único enlace', async ({ page }) => {
  await page.goto('/blog')
  await page.getByRole('button', { name: 'Solo esenciales' }).click()
  for (const selector of ['main article', 'main article:has(h3)']) {
    const card = page.locator(selector).filter({ has: page.locator('img') }).first()
    await expect(card.locator('a')).toHaveCount(1)
    const href = await card.locator('a').getAttribute('href')
    await card.locator('img').scrollIntoViewIfNeeded()
    const box = await card.locator('img').boundingBox()
    if (!box || !href) throw new Error('Tarjeta sin portada o destino')
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    await expect(page).toHaveURL(href)
  }
})

test('el titular y las acciones de entrenamiento caben en móviles estrechos', async ({ page }) => {
  await page.goto('/servicios/entrenamiento-online')
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 360, 375, 390, 412, 430, 768]) {
    await page.setViewportSize({ width, height: 812 })
    const clipped = await page.locator('main h1, main .btn-brand, main .btn-ghost').evaluateAll(elements =>
      elements.filter(el => {
        const bounds = el.getBoundingClientRect()
        return bounds.left < 0 || bounds.right > innerWidth || el.scrollWidth > el.clientWidth + 1
      }).map(el => el.textContent))
    expect(clipped, `Ancho de ${width}px`).toEqual([])
  }
  await expect(page.locator('a.fixed[href*="wa.me"]')).toBeHidden()
  await expect(page.locator('footer a[href*="wa.me"]')).toBeVisible()
})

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
  await page.locator('a[href^="#wr-apartado-"]').last().click()
  await expect(page.locator(':target h2').first()).toBeInViewport()
})

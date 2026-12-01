// Use the visible title prompt on every cold load that needs menu controls.
export async function enterMenu(page) {
  const prompt = page.locator('.title-entry:visible');
  await page.locator('.title-entry:visible, .title-menu:visible').first().waitFor();
  if (await prompt.count()) await prompt.click();
  await page.locator('.title-menu').waitFor();
}

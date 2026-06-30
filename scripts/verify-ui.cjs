const { chromium } = require('playwright');

const baseUrl = process.env.UI_BASE_URL || 'http://127.0.0.1:3000';
const chromePath = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';

async function checkNoOverlay(page, label, results) {
  const overlay = await page
    .locator('[data-nextjs-dialog], .nextjs-portal, .vite-error-overlay, #webpack-dev-server-client-overlay')
    .count();
  const bodyText = await page.locator('body').innerText();
  const widthOk = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  results.push({ label, overlay, bodyLength: bodyText.trim().length, widthOk });
}

async function main() {
  const results = [];
  const consoleErrors = [];
  const browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
  });

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  mobile.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  await mobile.goto(`${baseUrl}/learn`, { waitUntil: 'networkidle' });
  await mobile.getByText('今天的学习任务').waitFor();
  await mobile.getByText('企业文化').first().waitFor();
  await mobile.getByText('学习生态').first().waitFor();
  await checkNoOverlay(mobile, '/learn mobile', results);

  await mobile.goto(`${baseUrl}/learn/checkpoints/mission-vision-values`, { waitUntil: 'networkidle' });
  await mobile.getByText('学习材料').waitFor();
  await mobile.getByText('企业文化学习').waitFor();
  await mobile.getByText('资料来源').waitFor();
  await checkNoOverlay(mobile, '/learn/checkpoints/mission-vision-values mobile', results);

  await mobile.goto(`${baseUrl}/learn/checkpoints/mission-vision-values/quiz`, { waitUntil: 'networkidle' });
  await mobile.getByText('企业文化测验').waitFor();
  await mobile.getByRole('button', { name: /让性更健康/ }).click();
  await mobile.getByRole('button', { name: /不是单纯销售额第一/ }).click();
  await mobile.getByRole('button', { name: /平常心/ }).click();
  await mobile.getByRole('button', { name: /做正确的事/ }).click();
  await mobile.getByRole('button', { name: /不占便宜/ }).click();
  await mobile.getByRole('button', { name: '提交测验', exact: true }).click();
  await mobile.getByRole('button', { name: /确认提交/ }).click();
  await mobile.waitForURL('**/learn/results/attempt-*', { timeout: 10000 });
  await mobile.getByText('已达标，关卡通过').waitFor();
  await checkNoOverlay(mobile, 'quiz submit result mobile', results);

  await mobile.goto(`${baseUrl}/learn/checkpoints/learning-ecosystem`, { waitUntil: 'networkidle' });
  await mobile.getByText('学习生态学习').waitFor();
  await mobile.getByText('内容待业务确认').waitFor();
  await mobile.getByRole('heading', { name: '资料入口' }).waitFor();
  await mobile.getByRole('heading', { name: '导师机制与复盘动作' }).waitFor();
  await checkNoOverlay(mobile, '/learn/checkpoints/learning-ecosystem mobile', results);

  await mobile.goto(`${baseUrl}/learn/checkpoints/learning-ecosystem/quiz`, { waitUntil: 'networkidle' });
  await mobile.getByText('学习生态测验').waitFor();
  await mobile.getByRole('button', { name: /跳过材料/ }).click();
  await mobile.getByRole('button', { name: /已完成的关卡/ }).click();
  await mobile.getByRole('button', { name: /下一步动作/ }).click();
  await mobile.getByRole('button', { name: /只看最后一次口头确认/ }).click();
  await mobile.getByRole('button', { name: '提交测验', exact: true }).click();
  await mobile.getByRole('button', { name: /确认提交/ }).click();
  await mobile.waitForURL('**/learn/results/attempt-*', { timeout: 10000 });
  await mobile.getByText('未达标').waitFor();
  await mobile.getByText('错题反馈').waitFor();
  await checkNoOverlay(mobile, 'learning ecosystem failed result mobile', results);
  await mobile.close();

  const desktop = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  desktop.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });

  await desktop.goto(`${baseUrl}/admin`, { waitUntil: 'networkidle' });
  await desktop.getByText('学习结果看板').waitFor();
  await desktop.getByText('当前卡点').waitFor();
  await desktop.getByText('最近分').waitFor();
  await desktop.getByText('尝试').waitFor();
  await desktop.getByText('内容审核视角').waitFor();
  await desktop.getByText('待钉钉原文').waitFor();
  await desktop.getByText('暂不上线').first().waitFor();
  await desktop.getByText(/缺正式学习生态手册/).waitFor();
  await desktop.getByLabel('搜索学员').fill('李');
  await desktop.getByRole('button', { name: /查看/ }).click();
  await desktop.getByRole('dialog', { name: /李若晴/ }).waitFor();
  await checkNoOverlay(desktop, '/admin desktop drawer', results);
  await desktop.close();

  await browser.close();

  const failed = results.filter((result) => result.overlay > 0 || result.bodyLength === 0 || !result.widthOk);
  const report = { results, consoleErrors };
  console.log(JSON.stringify(report, null, 2));

  if (failed.length > 0 || consoleErrors.length > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

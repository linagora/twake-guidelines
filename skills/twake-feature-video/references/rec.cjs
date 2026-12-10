// Records one stageshow example as a WebM of any size (landscape or portrait).
// Run it from the stageshow workshop folder, Vite running on :5199 (PORT=<n> to change):
//   EX=<example> node rec.cjs <width> <height> <outDir> <durationMs>
// Landscape 1920 1200 then crop 1920:1080; portrait (mobile) 1080 1920, no crop.
// The window is recorded as asked; for landscape ask 120px more height than the
// frame so the frame never shows a grey band, and crop after.
const { chromium } = require(process.cwd() + '/node_modules/playwright-core')

// Run in the page. The stage is narrower than a portrait frame: paint the page with its own background, no white bands.
function fillExample() {
  document.querySelector('#example').setAttribute('data-ss-fill', '')
  const bg = getComputedStyle(document.querySelector('.ss-stage')).backgroundColor
  document.documentElement.style.background = bg
  document.body.style.background = bg
}

function stageRect() {
  return document.querySelector('.ss-stage').getBoundingClientRect()
}

;(async () => {
  const [w, h, out, dur] = [+process.argv[2], +process.argv[3], process.argv[4], +process.argv[5]]
  const example = process.env.EX
  if (!example || !(w > 0) || !(h > 0) || !out || !(dur > 0)) {
    console.error('usage: EX=<example> node rec.cjs <width> <height> <outDir> <durationMs>')
    process.exit(1)
  }
  const frameH = +process.env.FRAME_H || h // visible frame height (landscape: 1080 while h is 1200)
  const browser = await chromium.launch({ channel: 'chrome' })
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    recordVideo: { dir: out, size: { width: w, height: h } },
  })
  const page = await ctx.newPage()
  const port = process.env.PORT || 5199
  await page.goto('http://localhost:' + port + '/?capture=' + example)
  await page.waitForSelector('#example')
  const box = 'width:' + w + 'px;height:' + frameH + 'px;margin:0;padding:0;display:grid;place-items:center'
  await page.addStyleTag({ content: 'html,body{margin:0;padding:0;background:#fff;overflow:hidden} #root,#example{' + box + '}' })
  await page.evaluate(fillExample)
  await page.waitForTimeout(dur)
  console.log(JSON.stringify(await page.evaluate(stageRect)))
  await ctx.close()
  await browser.close()
})()

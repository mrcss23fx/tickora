const { open } = require("./harness");
(async () => {
  const { browser, page } = await open({ mobile: false, hash: "#inicio", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(2500);
  console.log(await page.evaluate(() => { const els = [...document.querySelectorAll("*")].filter(e => e.children.length < 6 && /Buenos días/.test(e.textContent)); return els.slice(0, 6).map(e => e.tagName + "." + [...e.classList].join(".")); }));
  console.log(await page.evaluate(() => { let e = [...document.querySelectorAll("*")].find(e => e.childElementCount === 0 && /Buenos días/.test(e.textContent)); const out = []; while (e && out.length < 6) { out.push(e.tagName + "." + [...e.classList].join(".")); e = e.parentElement; } return out; }));
  await browser.close();
})();

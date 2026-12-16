const { open } = require("./harness");
(async () => {
  const { browser, page } = await open({ mobile: false, hash: "#inicio", ls: { "tk-onb-done": 1 } });
  await page.waitForTimeout(4000);
  console.log(await page.evaluate(() => {
    const d = el => el ? (el.tagName.toLowerCase() + "." + [...el.classList].join(".")) : null, ser = [...document.querySelectorAll("*")].filter(e => /Instrument Serif/.test(getComputedStyle(e).fontFamily) && e.textContent.trim()).slice(0, 12).map(e => d(e) + " | " + e.textContent.trim().slice(0, 40) + " | " + getComputedStyle(e).fontSize);
    const h = [...document.querySelectorAll("h1")].map(e => d(e) + " > " + [...e.children].map(d).join(","));
    const logo = d(document.querySelector(".hbtop a, .hbtop-l a, [class*=logo]"));
    const cards = [...document.querySelectorAll(".hx-c")].map(d).slice(0, 5);
    const names = d(document.querySelector(".hx-cl5")) ;
    return { ser, h, logo, cards, names, top: [...document.querySelectorAll("header *")].slice(0, 6).map(d) };
  }));
  await browser.close();
})();

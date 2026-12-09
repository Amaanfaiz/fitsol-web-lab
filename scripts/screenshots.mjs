// Full-page screenshots of every page at 375, 768 and 1440 px, with an overflow check.
// Uses the Chrome DevTools Protocol directly (no extra packages): exact viewport widths, which
// headless "--screenshot --window-size" cannot do on Windows below ~500px.
//
// 1. npm run build && npx next start -p 3100
// 2. msedge --headless=new --remote-debugging-port=9333 --user-data-dir=<temp dir> about:blank
// 3. node scripts/screenshots.mjs 9333 http://localhost:3100 docs/screenshots/<YYYY-MM-DD>
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const [port, base, outDir] = process.argv.slice(2);
const routes = { "/": "dashboard", "/services": "services", "/bookings": "bookings", "/bookings/new": "new-booking", "/tasks": "tasks" };
const sizes = [
  { w: 375, h: 812, mobile: true },
  { w: 768, h: 1024, mobile: true },
  { w: 1440, h: 900, mobile: false },
];

const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
const waiters = [];
ws.addEventListener("message", (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message));
    else resolve(msg.result);
  } else if (msg.method) {
    for (const w of [...waiters]) if (w.method === msg.method) { waiters.splice(waiters.indexOf(w), 1); w.resolve(msg.params); }
  }
});
const send = (method, params = {}) =>
  new Promise((resolve, reject) => { const i = ++id; pending.set(i, { resolve, reject }); ws.send(JSON.stringify({ id: i, method, params })); });
const once = (method) => new Promise((resolve) => waiters.push({ method, resolve }));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await send("Page.enable");
for (const s of sizes) {
  await send("Emulation.setDeviceMetricsOverride", { width: s.w, height: s.h, deviceScaleFactor: 1, mobile: s.mobile });
  for (const [path, name] of Object.entries(routes)) {
    const loaded = once("Page.loadEventFired");
    await send("Page.navigate", { url: base + path });
    await loaded;
    await sleep(800); // let streamed Suspense content and fonts settle
    const { result } = await send("Runtime.evaluate", {
      expression: "JSON.stringify({sw: document.documentElement.scrollWidth, iw: innerWidth, h: document.documentElement.scrollHeight, skeleton: !!document.querySelector('[role=status][aria-busy=true], .animate-pulse')})",
      returnByValue: true,
    });
    const m = JSON.parse(result.value);
    const { data } = await send("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width: s.w, height: Math.max(m.h, s.h), scale: 1 },
    });
    const file = join(outDir, `${name}-${s.w}.png`);
    writeFileSync(file, Buffer.from(data, "base64"));
    console.log(`${name}-${s.w}.png  scrollWidth=${m.sw} innerWidth=${m.iw} height=${m.h} overflow=${m.sw > m.iw} skeleton=${m.skeleton}`);
  }
}
await send("Target.closeTarget", { targetId: target.id }).catch(() => {});
ws.close();

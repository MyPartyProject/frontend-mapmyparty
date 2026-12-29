// Run against a local passwordless production build. All requests are fulfilled from disk or fixtures.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const base = 'https://attendee.test';
const dist = process.env.SMOKE_DIST || 'dist';
const html = await readFile(join(dist, 'index.html'));
const assets = new Set(await readdir(join(dist, 'assets')));
const directory = await mkdtemp(join(tmpdir(), 'mmp-attendee-'));
const chrome = spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new','--disable-gpu','--in-process-gpu','--disable-background-networking', '--remote-debugging-pipe', `--user-data-dir=${directory}`, '--no-first-run', '--no-default-browser-check', 'about:blank'], { windowsHide: true, stdio: ['ignore','ignore','ignore','pipe','pipe'] });
let sessionId;
let signedIn = false;
const writes = [];
const errors = [];
try {
  let serial = 0;
  const pending = new Map();
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++serial;
    const timeout = setTimeout(() => { pending.delete(id); reject(new Error(`Timeout: ${method}`)); }, 15000);
    pending.set(id, { resolve: value => { clearTimeout(timeout); resolve(value); }, reject });
    chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
  });
  let buffer = "";
  chrome.stdio[4].setEncoding("utf8");
  chrome.stdio[4].on("data", chunk => {
    const messages = (buffer + chunk).split("\0");
    buffer = messages.pop();
    messages.forEach(receive);
  });
  async function receive(data) {
    const message = JSON.parse(data);
    if (message.id) { const item = pending.get(message.id); pending.delete(message.id); if (message.error) item?.reject(new Error(message.error.message)); else item?.resolve(message.result); return; }
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    if (message.method !== 'Fetch.requestPaused') return;
    const { requestId, request } = message.params;
    const path = new URL(request.url).pathname;
    if (!path.startsWith("/api/")) {
      const asset = path.match(/^\/assets\/([a-zA-Z0-9_.-]+)\.(js|css)$/);
      const document = message.params.resourceType === 'Document';
      const mime = asset ? (asset[2] === "js" ? "text/javascript" : "text/css") : "text/html";
      const body = asset && assets.has(path.slice(8)) ? await readFile(join(dist, path)) : document ? html : Buffer.alloc(0);
      return send("Fetch.fulfillRequest", { requestId, responseCode: 200, responseHeaders: [{name:"Content-Type",value:mime}], body:body.toString("base64") });
    }
    if (path === "/api/public/events/music/tickets") await delay(150);
    if (request.method === 'POST' || request.method === 'PATCH') writes.push({ path, method: request.method, body: JSON.parse(request.postData || '{}') });
    let payload = {};
    const user = { profileCompletion: {missingFields:["name","phone"]}, id: "fixture", name: null, email: "test@example.com", phone: null, role: "USER", sessionScope: "ATTENDEE" };
    if (path.endsWith("/demo/music")) payload = {
      id: "music", title: "Live Music", startDate: "2099-01-01T12:00:00Z", endDate: "2099-01-01T14:00:00Z",
      eventStatus: "UPCOMING", publishStatus: "PUBLISHED", type: "EXCLUSIVE",
    };
    if (path.endsWith("/music/tickets")) payload = [{ id: "ticket", name: "General", price: 500, totalQty: 10 }];
    if (path.endsWith("/auth/me") && signedIn) payload = { user, role: "USER", roles: ["USER"] };
    if (path.endsWith("/attendee/send-otp")) payload = { resendAfterSeconds: 60, expiresInSeconds: 600 };
    if (path.endsWith("/attendee/verify-otp") && request.method === "POST") {
      signedIn = true;
      payload = { user, isNewUser: true };
    }
    await send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }, { name: 'Access-Control-Allow-Origin', value: base }, { name: 'Access-Control-Allow-Credentials', value: 'true' }, { name: 'Access-Control-Allow-Headers', value: 'Content-Type, Authorization' }, { name: 'Access-Control-Allow-Methods', value: 'GET, POST, PATCH, OPTIONS' }], body: Buffer.from(JSON.stringify({ success: true, data: payload })).toString('base64') });
  };
  const evaluate = async expression => { const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true }); assert.ok(!result.exceptionDetails, JSON.stringify(result.exceptionDetails)); return result.result.value; };
  const until = async expression => { for (let i = 0; i < 100; i++) { if (await evaluate(expression)) return; await delay(100); } throw new Error(`Timed out: ${expression}\n${await evaluate('document.body.innerText.slice(0, 1000)')}`); };
  const visit = async path => { await send('Page.navigate', { url: base + path }); };
  const {targetId} = await send('Target.createTarget', {url:'about:blank'});
  ({sessionId} = await send('Target.attachToTarget', {targetId, flatten:true}));
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await visit("/auth?type=user&mode=signup");
  const emailSelector = ".attendee-auth-modal input[type=email]";
  await until('location.pathname === "/" && !!document.querySelector(".attendee-auth-modal input[type=email]")');
  await until('Math.abs(document.querySelector(".attendee-auth-modal").getBoundingClientRect().bottom - innerHeight) < 2');
  assert.equal(await evaluate('document.querySelectorAll("input[type=password]").length'), 0);
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
  await evaluate(`document.querySelector("${emailSelector}").focus()`);
  await send("Input.insertText", { text: "Test@example.com" });
  await evaluate(`document.querySelector("${emailSelector}").form.requestSubmit()`);
  await until('!!document.querySelector("input[autocomplete=one-time-code]")');
  await evaluate('history.back()');
  await until('location.pathname === "/" && !document.querySelector(".attendee-auth-modal")');
  await evaluate('history.forward()');
  await until('!!document.querySelector(".attendee-auth-modal input[autocomplete=one-time-code]")');
  await evaluate('document.querySelector("input[autocomplete=one-time-code]").focus()');
  await send("Input.insertText", { text: "1a#45b" });
  assert.equal(await evaluate('document.querySelector("#attendee-email-code").value'), "");
  for (const invalidPaste of ["abcdef", "123456x", "1234567", "12 345"]) {
    assert.equal(await evaluate(`(() => {
      const data = new DataTransfer();
      data.setData("text/plain", ${JSON.stringify(invalidPaste)});
      return document.querySelector("#attendee-email-code").dispatchEvent(
        new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true })
      );
    })()`), false);
  }
  await send("Input.insertText", { text: "01234" });
  assert.equal(await evaluate('document.querySelector("#attendee-email-code").form.querySelector("button").disabled'), true);
  await send("Input.insertText", { text: "5" });
  const verifyButton = 'document.querySelector("#attendee-email-code").form.querySelector("button")';
  await until(`!${verifyButton}.disabled`);
  assert.equal(writes.some(request => request.path.endsWith("/attendee/verify-otp")), false);
  await evaluate(`${verifyButton}.click()`);
  await until('location.pathname === "/dashboard"');
  assert.deepEqual(writes.filter(x => x.path.includes("/attendee/")).map(x => x.body),
    [{email: "test@example.com"}, {email: "test@example.com", otp: "012345"}]);
  await evaluate('sessionStorage.setItem("pendingBooking", JSON.stringify({ timestamp: Date.now(), ticketQuantities: {ticket:2}, returnUrl: "/events/demo/music?source=link" }))');
  await visit("/auth/google/callback?success=true&intent=attendee");
  await until('!!document.querySelector("#fullName")');
  assert.equal(await evaluate('location.pathname + location.search'), '/events/demo/music?source=link');
  assert.equal(await evaluate('document.querySelector("#email").value'), 'test@example.com');
  assert.equal(await evaluate('document.querySelector("#phone").value'), '');
  assert.equal(await evaluate('document.querySelector("#fullName").value'), '');
  signedIn = false;
  await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  for (const path of ["/auth", "/auth?type=user&forgot=true", "/auth?mode=login"]) {
    await visit(path);
    await until('location.pathname === "/" && !!document.querySelector(".attendee-auth-modal input[type=email]")');
    assert.equal(await evaluate('document.querySelectorAll("input[type=password]").length'), 0);
    assert.ok(await evaluate('document.body.innerText.includes("Continue with Google")'));
    await evaluate('document.querySelector(".attendee-auth-modal .modal-close-button").click()');
    await until('!document.querySelector(".attendee-auth-modal")');
  }
  await visit("/events/demo/music");
  await until('!!document.querySelector(\'[aria-label="Add General ticket"]\')');
  await evaluate('document.querySelector(\'[aria-label="Add General ticket"]\').click()');
  await until('[...document.querySelectorAll("button")].some(b => b.textContent.trim() === "Book Now" && !b.disabled)');
  await evaluate('[...document.querySelectorAll("button")].filter(b => b.textContent.trim() === "Book Now" && !b.disabled).at(-1).click()');
  await until('!!document.querySelector("[role=dialog] input[type=email]")');
  assert.equal(await evaluate('document.querySelectorAll("input[type=password]").length'), 0);
  await evaluate('document.querySelector("[role=dialog] input[type=email]").focus()');
  await send("Input.insertText", { text: "test@example.com" });
  await evaluate('document.querySelector("[role=dialog] input[type=email]").form.requestSubmit()');
  await until('!!document.querySelector("input[autocomplete=one-time-code]")');
  await evaluate('document.querySelector("input[autocomplete=one-time-code]").focus()');
  await send("Input.insertText", { text: "123456" });
  await until(`!${verifyButton}.disabled`);
  await evaluate(`${verifyButton}.click()`);
  await until('document.querySelector("#email")?.value === "test@example.com" && !!document.querySelector("#fullName")');
  signedIn = false;
  await visit("/auth?type=organizer");
  await until('!!document.querySelector("input[type=password]")');
  await visit("/auth?type=organizer&mode=signup");
  await until('!!document.querySelector("#signup-phone") && !!document.querySelector("#signup-password")');
  assert.deepEqual(errors, []);
  console.log("PASS desktop and mobile attendee OTP, inline billing, Google booking recovery and organizer access");
} finally {
  chrome.stdio[3].end();
  chrome.kill();
}

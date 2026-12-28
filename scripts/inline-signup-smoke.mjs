// Keep the original command for existing CI jobs. No browser or backend needed.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { attendeeDestination, isAttendeeSession, safeReturn } from "../src/utils/attendeeAuth.js";

globalThis.window = { location: { origin: "https://attendee.test" } };
const storage = new Map();
globalThis.sessionStorage = {
  getItem: key => storage.get(key) ?? null,
  removeItem: key => storage.delete(key),
};

const user = { id: "buyer", sessionScope: "ATTENDEE", role: "USER", roles: ["USER"] };
assert.ok(isAttendeeSession({ isAuthenticated: true, user }));
for (const patch of [{ sessionScope: null }, { id: "" }, { role: "ADMIN" }, { roles: ["USER", "ORGANIZER"] }]) {
  assert.ok(!isAttendeeSession({ isAuthenticated: true, user: { ...user, ...patch } }));
}
assert.ok(!isAttendeeSession({ isAuthenticated: false, user }));
for (const url of ["https://other.test", "//other.test", "/\\other.test", "/..//other.test", "javascript:void(0)"]) {
  assert.equal(safeReturn(url), "");
}
storage.set("postAuthRedirect", "/venues/music#reviews");
assert.equal(attendeeDestination(), "/venues/music#reviews");
assert.equal(attendeeDestination(), "/dashboard");
const returnUrl = "/events/demo/music?source=link";
for (const pending of [
  { timestamp: Date.now() - 1800001, returnUrl },
  { timestamp: Date.now() + 60000, returnUrl },
  { timestamp: Date.now(), returnUrl: "/admin" },
]) {
  storage.set("pendingBooking", JSON.stringify(pending));
  assert.equal(attendeeDestination("/profile"), "/profile");
  assert.ok(!storage.has("pendingBooking"));
}
storage.set("pendingBooking", JSON.stringify({ timestamp: Date.now(), returnUrl }));
assert.equal(attendeeDestination(), returnUrl + "&resumeBooking=true");
assert.ok(storage.has("pendingBooking"));
delete globalThis.sessionStorage;
assert.equal(attendeeDestination(), "/dashboard");

const source = file => readFile(new URL("../src/" + file, import.meta.url), "utf8");
const event = await source("pages/EventDetailNew.jsx");
const auth = await source("pages/Auth.jsx");
const modal = await source("components/AttendeeAuthModal.jsx");
assert.match(await source("App.jsx"), /<AttendeeAuthModal \/>/);
assert.match(event, /attendeeAuth: \{ ticketQuantities:/);
assert.match(auth, /attendeeAuth:/);
assert.doesNotMatch(auth, /<AttendeeAuth /);
assert.match(modal, /<AttendeeAuth\s/);
assert.doesNotMatch(auth + event, /VITE_ATTENDEE_PASSWORDLESS|handleInlineSignup/);
assert.doesNotMatch(event + await source("components/AttendeeAuth.jsx"), /type="password"|auth\/(login|signup)/);
console.log("PASS attendee sessions, booking recovery, safe redirects and shared sign-in");

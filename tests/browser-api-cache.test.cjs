const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const vm = require("node:vm");
const { stripTypeScriptTypes } = require("node:module");

const source = readFileSync(resolve(__dirname, "../lib/browser-api-cache.ts"), "utf8");
const compiled = stripTypeScriptTypes(source).replace(/^export /gm, "") + "\nexports.getBrowserApi = getBrowserApi; exports.ci4Url = ci4Url;";
function browser(fetch, withWindow = true) {
  const context = { exports: {}, URLSearchParams, fetch, ...(withWindow ? { window: {} } : {}) };
  vm.runInNewContext(compiled, context);
  return context.exports;
}
function response(payload, ok = true) {
  return { ok, status: ok ? 200 : 503, json: async () => payload };
}

test("public data is downloaded once and caller mutations do not change saved data", async () => {
  let calls = 0;
  const api = browser(async () => { calls++; return response({ ok: true, data: [{ name: "Cardiology" }] }); });
  const first = await api.getBrowserApi("specialities");
  first.data[0].name = "Changed by page script";
  const second = await api.getBrowserApi("/specialities");
  assert.equal(calls, 1);
  assert.equal(second.data[0].name, "Cardiology");
});

test("concurrent requests and reordered query parameters share one download", async () => {
  let calls = 0;
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  const api = browser(async url => {
    calls++;
    assert.equal(url, "/api/ci4/doctors?page=1&per_page=12&speciality_id=3");
    await gate;
    return response({ ok: true, data: [] });
  });
  const first = api.getBrowserApi("doctors?speciality_id=3", { per_page: 12, page: 1 });
  const second = api.getBrowserApi("doctors", { speciality_id: 3, page: 1, per_page: 12 });
  assert.equal(calls, 1);
  release();
  await Promise.all([first, second]);
});

test("different speciality filters keep separate data", async () => {
  let calls = 0;
  const api = browser(async url => { calls++; return response({ ok: true, data: url }); });
  const first = await api.getBrowserApi("doctors", { speciality_id: 1 });
  const second = await api.getBrowserApi("doctors", { speciality_id: 3 });
  assert.equal(calls, 2);
  assert.notEqual(first.data, second.data);
});

for (const failure of ["network", "http", "api", "json"]) {
  test(`${failure} errors are retried rather than saved`, async () => {
    let calls = 0;
    const api = browser(async () => {
      if (++calls === 1) {
        if (failure === "network") throw new Error("Offline");
        if (failure === "json") return { ok: true, json: async () => { throw new Error("Invalid JSON"); } };
        return response({ ok: false, errors: ["Try again"] }, failure !== "http");
      }
      return response({ ok: true, data: ["Fresh"] });
    });
    await assert.rejects(api.getBrowserApi("blogs"));
    const result = await api.getBrowserApi("blogs");
    assert.equal(calls, 2);
    assert.equal(result.data[0], "Fresh");
  });
}

test("appointment availability and search always reach the network", async () => {
  let calls = 0;
  const api = browser(async (_url, options) => {
    assert.equal(options.cache, "no-store");
    return response({ ok: true, data: ++calls });
  });
  for (const path of ["appointments/availability", "search"]) {
    const first = await api.getBrowserApi(path, { q: "heart" });
    const second = await api.getBrowserApi(path, { q: "heart" });
    assert.notEqual(first.data, second.data);
  }
  assert.equal(calls, 4);
});

test("reload creates a fresh cache and obtains changed API content", async () => {
  let version = 1;
  let calls = 0;
  const fetch = async () => { calls++; return response({ ok: true, data: version }); };
  const firstDocument = browser(fetch);
  assert.equal((await firstDocument.getBrowserApi("sliders")).data, 1);
  version = 2;
  assert.equal((await firstDocument.getBrowserApi("sliders")).data, 1);
  const reloadedDocument = browser(fetch);
  assert.equal((await reloadedDocument.getBrowserApi("sliders")).data, 2);
  assert.equal(calls, 2);
});

test("server consumers do not share browser data across visitors", async () => {
  let calls = 0;
  const api = browser(async () => response({ ok: true, data: ++calls }), false);
  await api.getBrowserApi("specialities");
  await api.getBrowserApi("specialities");
  assert.equal(calls, 2);
});

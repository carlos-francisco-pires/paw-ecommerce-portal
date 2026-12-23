const { describe, test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");

// swagger.js reads the environment when it is loaded, so every test
// clears the require cache and loads it again with its own value.
function carregarSwagger() {
  delete require.cache[require.resolve("../swagger")];
  return require("../swagger");
}

describe("Swagger server URL", () => {
  beforeEach(() => {
    delete process.env.API_PUBLIC_URL;
  });

  test("defaults to the local backend", () => {
    const spec = carregarSwagger();
    assert.deepEqual(spec.servers, [{ url: "http://localhost:3000" }]);
  });

  test("uses API_PUBLIC_URL when it is set", () => {
    process.env.API_PUBLIC_URL = "https://api.example.com";
    const spec = carregarSwagger();
    assert.deepEqual(spec.servers, [{ url: "https://api.example.com" }]);
  });
});

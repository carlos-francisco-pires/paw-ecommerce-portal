const { describe, test } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const mongoose = require("mongoose");

const { usarBaseDeDadosDeTeste } = require("./setup");
const app = require("../app");

usarBaseDeDadosDeTeste();

describe("Test environment", () => {
  test("the API answers without calling listen()", async () => {
    const res = await request(app).get("/");
    assert.equal(res.status, 200);
  });

  test("Mongoose is connected to the in-memory MongoDB, not the real database", () => {
    const { host } = mongoose.connection;
    assert.equal(host, "127.0.0.1", "the tests must only use the local in-memory server");
  });
});

import test from "node:test";
import assert from "node:assert/strict";
import { licenseRequired } from "../runtimes.js";

test("on-prem runs require a gateway license", () => {
  assert.equal(licenseRequired("on-prem"), true);
  assert.equal(licenseRequired("on-prem", "gateway"), true);
  assert.equal(licenseRequired("on-prem", "event-gateway"), true);
  assert.equal(licenseRequired("on-prem", "operator"), true);
  assert.equal(licenseRequired("on-prem", "kic"), true);
});

test("konnect runs require no gateway license", () => {
  assert.equal(licenseRequired("konnect"), false);
  assert.equal(licenseRequired("konnect", "gateway"), false);
});

test("an on-prem mesh run needs no gateway license", () => {
  assert.equal(licenseRequired("on-prem", "mesh"), false);
});

import test from "node:test";
import assert from "node:assert/strict";
import { licenseRequired, runRequiresLicense } from "../runtimes.js";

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

test("a run naming mesh proceeds without a license", () => {
  assert.equal(runRequiresLicense(["on-prem"], ["mesh"]), false);
});

test("a run naming gateway still fails fast without a license", () => {
  assert.equal(runRequiresLicense(["on-prem"], ["gateway"]), true);
});

test("a run naming mesh and gateway still fails fast, because gateway needs a license", () => {
  assert.equal(runRequiresLicense(["on-prem"], ["mesh", "gateway"]), true);
});

test("a konnect run proceeds without a license whatever the product", () => {
  assert.equal(runRequiresLicense(["konnect"], ["gateway"]), false);
  assert.equal(runRequiresLicense(["konnect"], ["mesh"]), false);
});

test("an unscoped model list fails fast when one model needs a license", () => {
  assert.equal(runRequiresLicense(["on-prem", "konnect"], ["gateway"]), true);
});

test("an unset product list falls back to the deployment model alone", () => {
  assert.equal(runRequiresLicense(["on-prem"], []), true);
  assert.equal(runRequiresLicense(["konnect"], []), false);
});

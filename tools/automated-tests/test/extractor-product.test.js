import { test } from "node:test";
import assert from "node:assert/strict";

import { deriveProduct } from "../instructions/extractor.js";

test("a konnect setup marker on a mesh page derives mesh", () => {
  assert.equal(deriveProduct(["konnect"], ["mesh"]), "mesh");
});

test("a konnect setup marker keeps the existing product derivations", () => {
  assert.equal(deriveProduct(["konnect"], ["gateway"]), "gateway");
  assert.equal(deriveProduct(["konnect"], ["ai-gateway"]), "ai-gateway");
  assert.equal(deriveProduct(["konnect"], ["event-gateway"]), "event-gateway");
  assert.equal(deriveProduct(["konnect"], ["operator"]), "operator");
});

test("an ai-gateway v1 page still derives gateway", () => {
  assert.equal(
    deriveProduct(["konnect"], ["gateway", "ai-gateway"]),
    "gateway",
  );
});

test("a product object setup marker names the product", () => {
  assert.equal(deriveProduct([{ gateway: "3.9" }], ["gateway"]), "gateway");
  assert.equal(deriveProduct([{ mesh: "3.0" }], ["mesh"]), "mesh");
});

test("a plain string setup marker names the product", () => {
  assert.equal(deriveProduct(["mesh"], ["mesh"]), "mesh");
  assert.equal(deriveProduct(["operator"], ["operator"]), "operator");
});

test("an unrecognised product does not become gateway", () => {
  assert.notEqual(deriveProduct(["konnect"], ["identity"]), "gateway");
});

test("a mesh page never derives gateway", () => {
  assert.notEqual(deriveProduct(["konnect"], ["mesh"]), "gateway");
  assert.notEqual(deriveProduct(["konnect"], ["mesh", "gateway"]), "gateway");
});

import test from "node:test";
import assert from "node:assert/strict";
import { mapEmbedLink, mapSearchLink, telLink } from "../lib/links.ts";

test("map links URL-encode the editable gym address", () => {
  const address = "PB Building Lacong, Tagudin, Ilocos Sur";
  assert.equal(
    mapSearchLink(address),
    "https://www.google.com/maps/search/?api=1&query=PB%20Building%20Lacong%2C%20Tagudin%2C%20Ilocos%20Sur%2C%20Philippines",
  );
  assert.equal(
    mapEmbedLink(address),
    "https://www.google.com/maps?q=PB%20Building%20Lacong%2C%20Tagudin%2C%20Ilocos%20Sur%2C%20Philippines&output=embed",
  );
  // Characters that could alter the query string are encoded, not passed through.
  assert.match(mapSearchLink("A&B?x=1"), /A%26B%3Fx%3D1/);
});

test("telLink keeps only digits and a leading plus", () => {
  assert.equal(telLink("0936 627 0200"), "tel:09366270200");
  assert.equal(telLink("+63 (936) 627-0200"), "tel:+639366270200");
  assert.equal(telLink("not a number"), "tel:");
});

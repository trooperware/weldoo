import assert from "node:assert/strict";
import { test } from "node:test";

import { signInSchema } from "../src/lib/validators/auth.ts";

test("sign in accepts a copied email with surrounding whitespace and mixed case", () => {
  const result = signInSchema.parse({ email: "  MEMBER@Example.com  ", password: "secret" });
  assert.equal(result.email, "member@example.com");
});

test("sign in rejects blank and malformed email addresses", () => {
  for (const email of ["", "   ", "member", "member@", "a b@example.com"]) {
    const result = signInSchema.safeParse({ email, password: "secret" });
    assert.equal(result.success, false, email);
    assert.equal(result.error.issues[0].path[0], "email");
  }
});

test("sign in requires a password without applying registration length rules", () => {
  assert.equal(signInSchema.safeParse({ email: "member@example.com", password: "" }).success, false);
  assert.equal(signInSchema.safeParse({ email: "member@example.com", password: "x" }).success, true);
});

test("sign in preserves the password exactly, including whitespace", () => {
  const password = "  significant spaces  ";
  assert.equal(signInSchema.parse({ email: "member@example.com", password }).password, password);
});

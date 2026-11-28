import { describe, expect, it } from "vitest";
import { puede } from "../auth/Sesion.jsx";

describe("permisos por rol", () => {
  it("el modo presentación es solo para administradores", () => {
    expect(puede("admin", "presentar")).toBe(true);
    expect(puede("analista", "presentar")).toBe(false);
    expect(puede("lector", "presentar")).toBe(false);
    expect(puede(undefined, "presentar")).toBe(false);
  });
  it("el seguimiento lo editan administradores y analistas, no los lectores", () => {
    expect(puede("analista", "seguimiento")).toBe(true);
    expect(puede("lector", "seguimiento")).toBe(false);
  });
});

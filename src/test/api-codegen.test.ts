import { describe, expect, it } from "vitest";
import { filterOperations, generateClient, parseSpec, sampleSpec } from "@/lib/api-codegen";

describe("API code generation", () => {
  it("parses every operation from an OpenAPI document", () => {
    const spec = parseSpec(sampleSpec);
    expect(spec.operations.map((o) => o.operationId)).toEqual([
      "listPets",
      "createPet",
      "getPet",
      "deletePet",
      "listOrders",
    ]);
  });

  it("rejects files that are not API schemas", () => {
    expect(() => parseSpec("not json")).toThrow();
    expect(() => parseSpec('{"hello": 1}')).toThrow();
  });

  it("narrows operations using the plain-language request", () => {
    const spec = parseSpec(sampleSpec);
    const ops = filterOperations(spec.operations, "only the orders endpoints");
    expect(ops.map((o) => o.operationId)).toEqual(["listOrders"]);
  });

  it("generates a client in each selected language", () => {
    const spec = parseSpec(sampleSpec);
    expect(generateClient(spec, spec.operations, "typescript")).toContain("getPet(petId: string)");
    expect(generateClient(spec, spec.operations, "python")).toContain("def get_pet(self, pet_id: str)");
    expect(generateClient(spec, spec.operations, "go")).toContain("func (c *PetStoreClient) GetPet(petId string)");
  });
});

import { cn } from "./utils";

describe("utils", () => {
  it("merges class names and deduplicates correctly", () => {
    expect(cn("text-sm", "font-medium", "text-sm")).toBe("text-sm font-medium");
  });
});

import { COMPONENT } from "./component";

describe("component", () => {
  it("names the component after its repo", () => {
    expect(COMPONENT).toBe("tempc-web");
  });
});

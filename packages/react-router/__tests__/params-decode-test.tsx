import * as React from "react";
import * as TestRenderer from "react-test-renderer";
import {
  MemoryRouter,
  Routes,
  Route,
  generatePath,
  useMatch,
  useParams,
} from "react-router";

describe("Decoding params", () => {
  it("works", () => {
    function Content() {
      return <p>The params are {JSON.stringify(useParams())}</p>;
    }

    let renderer: TestRenderer.ReactTestRenderer;
    TestRenderer.act(() => {
      renderer = TestRenderer.create(
        <MemoryRouter initialEntries={["/content/%2F"]}>
          <Routes>
            <Route
              path="content/*"
              element={
                <Routes>
                  <Route path=":id" element={<Content />} />
                </Routes>
              }
            />
          </Routes>
        </MemoryRouter>,
      );
    });

    expect(renderer.toJSON()).toMatchInlineSnapshot(`
      <p>
        The params are 
        {"*":"/","id":"/"}
      </p>
    `);
  });

  it("preserves literal %2F in nested splat and named params", () => {
    function Content() {
      return <p>{JSON.stringify(useParams())}</p>;
    }

    let renderer: TestRenderer.ReactTestRenderer;
    TestRenderer.act(() => {
      renderer = TestRenderer.create(
        <MemoryRouter initialEntries={["/content/%252F"]}>
          <Routes>
            <Route
              path="content/*"
              element={
                <Routes>
                  <Route path=":id" element={<Content />} />
                </Routes>
              }
            />
          </Routes>
        </MemoryRouter>,
      );
    });

    expect(renderer.toJSON()).toEqual({
      type: "p",
      props: {},
      children: ['{"*":"%2F","id":"%2F"}'],
    });
  });

  it.each([
    ["/branches/fix%252Fmy-fix", "fix%2Fmy-fix"],
    ["/branches/fix%252fmy-fix", "fix%2fmy-fix"],
    ["/branches/fix%2Fmy-fix", "fix/my-fix"],
    ["/branches/fix%2fmy-fix", "fix/my-fix"],
    ["/branches/fix%25252Fmy-fix", "fix%252Fmy-fix"],
    ["/branches/a%252Fb%2Fc", "a%2Fb/c"],
    ["/branches/a%2Fb%252Fc", "a/b%2Fc"],
  ])("decodes %s into branch param %s", (entry, expectedBranch) => {
    function Branch() {
      return <p>{useParams().branch}</p>;
    }

    let renderer: TestRenderer.ReactTestRenderer;
    TestRenderer.act(() => {
      renderer = TestRenderer.create(
        <MemoryRouter initialEntries={[entry]}>
          <Routes>
            <Route path="branches/:branch" element={<Branch />} />
          </Routes>
        </MemoryRouter>,
      );
    });

    expect(renderer.toJSON()).toEqual({
      type: "p",
      props: {},
      children: [expectedBranch],
    });
  });

  it.each(["fix%2Fmy-fix", "fix/my-fix"])(
    "round-trips %s via generatePath and useParams",
    (branch) => {
      function Branch() {
        return <p>{useParams().branch}</p>;
      }

      let entry = generatePath("/branches/:branch", { branch });
      let renderer: TestRenderer.ReactTestRenderer;
      TestRenderer.act(() => {
        renderer = TestRenderer.create(
          <MemoryRouter initialEntries={[entry]}>
            <Routes>
              <Route path="branches/:branch" element={<Branch />} />
            </Routes>
          </MemoryRouter>,
        );
      });

      expect(renderer.toJSON()).toEqual({
        type: "p",
        props: {},
        children: [branch],
      });
    },
  );

  it("preserves literal %2F in useMatch params and pathnameBase", () => {
    let matched: ReturnType<typeof useMatch>;
    function MatchProbe() {
      matched = useMatch("/branches/:branch");
      return null;
    }

    TestRenderer.act(() => {
      TestRenderer.create(
        <MemoryRouter initialEntries={["/branches/fix%252Fmy-fix"]}>
          <Routes>
            <Route path="*" element={<MatchProbe />} />
          </Routes>
        </MemoryRouter>,
      );
    });

    expect(matched).toMatchObject({
      params: { branch: "fix%2Fmy-fix" },
      pathnameBase: "/branches/fix%252Fmy-fix",
    });
  });

  it("falls back with a warning on malformed percent encodings", () => {
    let warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    function Branch() {
      return <p>{useParams().branch}</p>;
    }

    try {
      let renderer: TestRenderer.ReactTestRenderer;
      TestRenderer.act(() => {
        renderer = TestRenderer.create(
          <MemoryRouter initialEntries={["/branches/%E0%A4%A"]}>
            <Routes>
              <Route path="branches/:branch" element={<Branch />} />
            </Routes>
          </MemoryRouter>,
        );
      });

      expect(warn).toHaveBeenCalled();
      expect(renderer!.toJSON()).toEqual({
        type: "p",
        props: {},
        children: ["%E0%A4%A"],
      });
    } finally {
      warn.mockRestore();
    }
  });
});

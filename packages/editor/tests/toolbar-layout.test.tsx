import { render } from "@testing-library/react";
import { describe, expect, test } from "vite-plus/test";

import { basicKit, Editor } from "../src";
import { layoutToolbar } from "../src/components/Toolbar";

// Five groups of 100px; every group but the first carries a 10px divider.
const flow = [100, 110, 110, 110, 110];
const dividers = [0, 10, 10, 10, 10];

describe("layoutToolbar", () => {
  test("one row: shows everything that fits with the pinned groups", () => {
    expect(
      layoutToolbar({ flow, dividers, pinned: 50, more: 30, available: 1000, rows: 1 }),
    ).toEqual({
      shown: 5,
      rowStarts: [0],
    });
  });

  test("one row: keeps room for pinned groups and More, the rest overflows", () => {
    // 100 + 110 + 50 + 30 = 290 fits in 300; a third group would not.
    expect(
      layoutToolbar({ flow, dividers, pinned: 50, more: 30, available: 300, rows: 1 }),
    ).toEqual({
      shown: 2,
      rowStarts: [0],
    });
  });

  test("two rows: fills the first row, then the second, before using More", () => {
    // Row 1: 100 + 110 = 210 (a third group, 320, does not fit in 300).
    // Row 2 starts at group 2 without its divider: 100 + 110 + 50 (pinned) = 260; group 4 needs 370.
    expect(
      layoutToolbar({ flow, dividers, pinned: 50, more: 30, available: 300, rows: 2 }),
    ).toEqual({
      shown: 4,
      rowStarts: [0, 2],
    });
  });

  test("two rows: everything fits, so no More button is reserved", () => {
    expect(
      layoutToolbar({ flow, dividers, pinned: 50, more: 30, available: 330, rows: 2 }),
    ).toEqual({
      shown: 5,
      rowStarts: [0, 3],
    });
  });

  test("a group wider than a row still gets a row of its own", () => {
    expect(
      layoutToolbar({
        flow: [400, 110],
        dividers: [0, 10],
        pinned: 0,
        more: 30,
        available: 300,
        rows: 3,
      }),
    ).toEqual({ shown: 2, rowStarts: [0, 1] });
  });

  test("no width yet (not laid out): shows every group on one row", () => {
    expect(layoutToolbar({ flow, dividers, pinned: 50, more: 30, available: 0, rows: 2 })).toEqual({
      shown: 5,
      rowStarts: [0],
    });
  });
});

describe("toolbarRows", () => {
  test("renders the toolbar as rows", () => {
    const { container } = render(<Editor features={basicKit()} toolbarRows={2} />);
    const toolbar = container.querySelector(".ce-toolbar");
    expect(toolbar?.classList.contains("ce-toolbar-rows")).toBe(true);
    expect(toolbar?.querySelectorAll(":scope > .ce-toolbar-row").length).toBeGreaterThan(0);
  });

  test("one row by default", () => {
    const { container } = render(<Editor features={basicKit()} />);
    expect(container.querySelector(".ce-toolbar-row")).toBeNull();
  });
});

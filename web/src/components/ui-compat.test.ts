import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { describe, expect, it } from "vitest";

import { Button, Badge, Typography, Small, H2 } from "./ui-compat";

describe("UI library API migration preserves dashboard contracts", () => {
  it("preserves compact heading semantics and IDs for labelled dialogs", () => {
    const html = renderToStaticMarkup(createElement(H2, { variant: "sm", id: "dialog-title", children: "Delete" }));
    expect(html).toMatch(/^<h2/);
    expect(html).toContain('id="dialog-title"');
    expect(html).toContain("text-[.9375rem]");
  });
  it("keeps compact Small typography on a semantic small element", () => {
    const html = renderToStaticMarkup(createElement(Small, { variant: "sm", children: "Status" }));
    expect(html).toMatch(/^<small/);
    expect(html).toContain("text-[.9375rem]");
  });
  it("keeps compact destructive and ghost buttons styled without leaking obsolete DOM props", () => {
    const html = renderToStaticMarkup(createElement(Button, { ghost: true, destructive: true, size: "xs", "aria-label": "Delete", disabled: true }));
    expect(html).toContain("text-destructive");
    expect(html).toContain('aria-label="Delete"');
    expect(html).toContain("disabled");
    expect(html).not.toMatch(/\s(?:ghost|destructive|outlined|invert)=/);
    expect(html).toContain("p-1");
  });

  it("retains each status badge's semantic color without leaking tone", () => {
    for (const tone of ["success", "warning", "destructive"] as const) {
      const html = renderToStaticMarkup(createElement(Badge, { tone, children: tone }));
      expect(html).toContain(`text-${tone}`);
      expect(html).not.toContain(" tone=");
    }
  });

  it("keeps the dashboard's compact typography sizing and legacy font selection", () => {
    const html = renderToStaticMarkup(createElement(Typography, { variant: "sm", mondwest: true, children: "Hermes" }));
    expect(html).toContain("text-[.9375rem]");
    expect(html).toContain("font-mondwest");
    expect(html).not.toContain(" mondwest=");
  });
});

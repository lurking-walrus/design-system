import { render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { FEELS, FeelScript } from "./feel-picker";

afterEach(() => {
	document.documentElement.removeAttribute("data-feel");
	localStorage.clear();
});

/** Evaluate the generated script the way the browser would before first paint. */
function runFeelScript(): string | null {
	const { container } = render(<FeelScript />);
	new Function(container.querySelector("script")?.innerHTML ?? "")();
	return document.documentElement.getAttribute("data-feel");
}

describe("FeelScript", () => {
	it.each(FEELS.map((feel) => feel.id))("applies the stored feel %s", (id) => {
		localStorage.setItem("feel", id);
		expect(runFeelScript()).toBe(id);
	});

	it.each([null, "unknown"])("falls back to the default when storage holds %s", (stored) => {
		if (stored !== null) localStorage.setItem("feel", stored);
		expect(runFeelScript()).toBe("modern-neutral");
	});
});

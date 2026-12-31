import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Toaster, toast } from "./toast";

const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const show = (fire: () => unknown) => {
	act(() => {
		fire();
	});
	// Radix announces two frames after the toast mounts.
	tick(50);
};
const toasts = () => [...document.querySelectorAll<HTMLElement>("li[data-variant]")];
const toastAt = (index: number) => toasts()[index] as HTMLElement;
const region = () => screen.getByRole("region", { name: "Notifications (F8)" });
// The live region Radix writes to; it lasts one second.
const announcer = () => document.querySelector('[role="status"][aria-live]');

beforeEach(() => {
	vi.useFakeTimers();
	// jsdom says the document has no focus until something in it is focused.
	vi.spyOn(document, "hasFocus").mockReturnValue(true);
	render(<Toaster />);
});

afterEach(() => {
	act(() => toast.dismiss());
	vi.useRealTimers();
	vi.restoreAllMocks();
});

describe("toast", () => {
	it.each([
		["default", toast, "polite"],
		["success", toast.success, "polite"],
		["warning", toast.warning, "polite"],
		["error", toast.error, "assertive"],
	] as const)(
		"%s is announced %s, with an icon, text and a close button",
		(variant, fire, live) => {
			show(() => fire("Saved", { description: "All good." }));
			expect(announcer()?.getAttribute("aria-live")).toBe(live);
			expect(announcer()?.textContent).toContain("Saved");
			const item = toastAt(0);
			expect(item.dataset.variant).toBe(variant);
			expect(item.querySelector("svg[aria-hidden='true']")).not.toBeNull();
			expect(item.textContent).toContain("All good.");
			expect(item.classList).toContain("text-foreground");
			expect(within(item).getByRole("button", { name: "Close" })).toBeDefined();
		},
	);

	it.each([
		["default", () => toast("m"), 5000],
		["success", () => toast.success("m"), 5000],
		["warning", () => toast.warning("m"), 8000],
		["error", () => toast.error("m"), 10_000],
		["short error", () => toast.error("m", { duration: 1000 }), 10_000],
		[
			"short action",
			() => toast("m", { duration: 1000, action: { label: "Undo", onClick() {} } }),
			10_000,
		],
		["custom", () => toast("m", { duration: 2000 }), 2000],
	])("%s closes itself at the right time", (_name, fire, duration) => {
		act(() => {
			fire();
		});
		tick(duration - 100);
		expect(toasts()).toHaveLength(1);
		tick(200);
		expect(toasts()).toHaveLength(0);
	});

	it.each([
		["hover", () => fireEvent.pointerMove(toastAt(0)), () => fireEvent.pointerLeave(region())],
		["focus", () => act(() => toastAt(0).focus()), () => act(() => toastAt(0).blur())],
		[
			"a background window",
			() => act(() => void window.dispatchEvent(new Event("blur"))),
			() => act(() => void window.dispatchEvent(new Event("focus"))),
		],
	])("pauses the timer for %s", (_name, pause, resume) => {
		show(() => toast("m"));
		pause();
		tick(60_000);
		expect(toasts()).toHaveLength(1);
		resume();
		tick(5100);
		expect(toasts()).toHaveLength(0);
	});

	it.each([
		[
			"closed under the pointer",
			() => fireEvent.click(screen.getByRole("button", { name: "Close" })),
		],
		["closed with Escape", () => fireEvent.keyDown(toastAt(0), { key: "Escape" })],
		["dismissed", () => act(() => toast.dismiss())],
	])("still times out the next toast after the last one is %s", (_name, close) => {
		show(() => toast("first"));
		fireEvent.pointerMove(toastAt(0));
		act(() => toastAt(0).focus());
		close();
		tick(10);
		show(() => toast("second"));
		tick(5100);
		expect(toasts()).toHaveLength(0);
	});

	it("closes on Escape from inside and from the page", () => {
		show(() => toast("one"));
		act(() => toastAt(0).focus());
		fireEvent.keyDown(toastAt(0), { key: "Escape" });
		expect(toasts()).toHaveLength(0);
		show(() => toast("two"));
		fireEvent.keyDown(document.body, { key: "Escape" });
		expect(toasts()).toHaveLength(0);
	});

	it("moves the focus to the region on F8", () => {
		show(() => toast("m"));
		fireEvent.keyDown(document, { key: "F8", code: "F8" });
		expect(region().contains(document.activeElement)).toBe(true);
	});

	it("runs the action and closes", () => {
		const onClick = vi.fn();
		show(() => toast("Deleted", { action: { label: "Undo", onClick } }));
		fireEvent.click(screen.getByRole("button", { name: "Undo" }));
		expect(onClick).toHaveBeenCalledTimes(1);
		expect(toasts()).toHaveLength(0);
	});

	it("shows three and queues the rest, oldest first", () => {
		show(() => {
			for (const name of ["one", "two", "three", "four"]) toast(name);
		});
		expect(toasts().map((item) => item.textContent?.trim())).toEqual(["one", "two", "three"]);
		fireEvent.click(within(toastAt(0)).getByRole("button", { name: "Close" }));
		expect(toasts().map((item) => item.textContent?.trim())).toEqual(["two", "three", "four"]);
	});

	it("dismisses by id, shown or queued", () => {
		const ids: string[] = [];
		show(() => {
			for (const name of ["one", "two", "three", "four"]) ids.push(toast(name));
		});
		act(() => toast.dismiss(ids[3]));
		act(() => toast.dismiss(ids[1]));
		expect(toasts().map((item) => item.textContent?.trim())).toEqual(["one", "three"]);
	});

	it("announces the title, description and action as separate words", () => {
		show(() =>
			toast("Changes saved", {
				description: "Your profile is up to date.",
				action: { label: "Undo", onClick() {} },
			}),
		);
		expect(announcer()?.textContent?.replace(/\s+/g, " ").trim()).toBe(
			"Notification Changes saved Your profile is up to date. Undo",
		);
	});

	it("shows an error at once and ahead of what is waiting", () => {
		const texts = () => toasts().map((item) => item.textContent?.trim());
		show(() => {
			for (const name of ["one", "two", "three", "four"]) toast(name);
			toast.error("broken");
			toast.error("also broken");
		});
		expect(texts()).toEqual(["one", "two", "three", "broken", "also broken"]);
		fireEvent.click(within(toastAt(0)).getByRole("button", { name: "Close" }));
		expect(texts()).toEqual(["two", "three", "broken", "also broken"]);
	});

	it("shows five of ten errors at once, and queues the rest ahead of other toasts", () => {
		const texts = () => toasts().map((item) => item.textContent?.trim());
		const close = () => fireEvent.click(within(toastAt(0)).getByRole("button", { name: "Close" }));
		show(() => {
			toast("waiting");
			toast("waiting too");
			toast("and a third");
			toast("fourth");
		});
		show(() => {
			for (let n = 1; n <= 10; n++) toast.error(`e${n}`);
		});
		expect(texts()).toEqual(["waiting", "waiting too", "and a third", "e1", "e2"]);
		close();
		close();
		close();
		expect(texts()).toEqual(["e1", "e2", "e3", "e4", "e5"]);
		// The waiting toast comes after the last error.
		for (let n = 0; n < 10; n++) close();
		expect(texts()).toEqual(["fourth"]);
		act(() => toast.dismiss());
		show(() => {
			for (let n = 1; n <= 10; n++) toast.error(`e${n}`);
		});
		expect(texts()).toEqual(["e1", "e2", "e3", "e4", "e5"]);
		close();
		expect(texts()).toEqual(["e2", "e3", "e4", "e5", "e6"]);
	});

	it("waits for the window before timing a toast made in the background", () => {
		vi.mocked(document.hasFocus).mockReturnValue(false);
		show(() => toast("m"));
		tick(60_000);
		expect(toasts()).toHaveLength(1);
		act(() => void window.dispatchEvent(new Event("focus")));
		tick(4900);
		expect(toasts()).toHaveLength(1);
		tick(200);
		expect(toasts()).toHaveLength(0);
	});

	it("only animates when motion is allowed", () => {
		show(() => toast("m"));
		const animated = [...toastAt(0).classList].filter((name) => /animate-|slide-/.test(name));
		expect(animated.length).toBeGreaterThan(0);
		expect(animated.every((name) => name.startsWith("motion-safe:"))).toBe(true);
	});
});

describe("announcementLabel", () => {
	it("replaces the word Radix puts first", () => {
		render(<Toaster announcementLabel="Aviso" />);
		show(() => toast("m"));
		const said = [...document.querySelectorAll('[role="status"][aria-live]')];
		expect(said.map((node) => node.textContent?.trim())).toContain("Aviso m");
	});
});

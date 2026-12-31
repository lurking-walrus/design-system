import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Checkbox } from "./checkbox";
import { Field } from "./field";
import { Input } from "./input";
import { Select, SelectTrigger, SelectValue } from "./select";
import { Switch } from "./switch";
import { Textarea } from "./textarea";

const controls = [
	{ name: "Input", role: "textbox", control: <Input /> },
	{ name: "Textarea", role: "textbox", control: <Textarea /> },
	{ name: "native input", role: "textbox", control: <input /> },
	{
		name: "SelectTrigger",
		role: "combobox",
		control: (
			<Select>
				<SelectTrigger>
					<SelectValue placeholder="Pick one" />
				</SelectTrigger>
			</Select>
		),
	},
	{ name: "Checkbox", role: "checkbox", control: <Checkbox /> },
	{ name: "Switch", role: "switch", control: <Switch /> },
];

const ids = (element: HTMLElement) => element.getAttribute("aria-describedby")?.split(" ") ?? [];
const text = (id: string) => document.getElementById(id)?.textContent;

describe.each(controls)("Field with $name", ({ role, control }) => {
	it("names the control and adds no description, invalid or required state", () => {
		render(<Field label="Title">{control}</Field>);
		const element = screen.getByRole(role, { name: "Title" });
		expect(element.id).not.toBe("");
		expect(element.hasAttribute("aria-describedby")).toBe(false);
		expect(element.hasAttribute("aria-invalid")).toBe(false);
		expect(element.getAttribute("aria-required")).not.toBe("true");
		expect(screen.queryByRole("alert")).toBeNull();
	});

	it("describes the control with help then error, and marks it invalid and required", () => {
		render(
			<Field label="Title" help="Some help" error="Some error" required>
				{control}
			</Field>,
		);
		const element = screen.getByRole(role, { name: "Title" });
		expect(ids(element).map(text)).toEqual(["Some help", "Some error"]);
		expect(element.getAttribute("aria-invalid")).toBe("true");
		expect(element.getAttribute("aria-required")).toBe("true");
		expect(screen.getByRole("alert").textContent).toBe("Some error");
		expect(screen.getByText("*").getAttribute("aria-hidden")).toBe("true");
	});

	it("lists only the messages that are present", () => {
		const { rerender } = render(
			<Field label="Title" help="Some help" error="">
				{control}
			</Field>,
		);
		const element = () => screen.getByRole(role, { name: "Title" });
		expect(ids(element()).map(text)).toEqual(["Some help"]);
		expect(element().hasAttribute("aria-invalid")).toBe(false);
		rerender(
			<Field label="Title" error="Some error">
				{control}
			</Field>,
		);
		expect(ids(element()).map(text)).toEqual(["Some error"]);
	});
});

describe("Field", () => {
	it("keeps the control's own id and description", () => {
		render(
			<Field label="Title" help="Some help">
				<Input id="mine" aria-describedby="other" />
			</Field>,
		);
		const input = screen.getByRole("textbox", { name: "Title" });
		expect(input.id).toBe("mine");
		expect(ids(input)).toHaveLength(2);
		expect(ids(input)[1]).toBe("other");
	});

	it("gives two fields different ids", () => {
		render(
			<>
				<Field label="First">
					<Input />
				</Field>
				<Field label="Second">
					<Input />
				</Field>
			</>,
		);
		expect(screen.getByRole("textbox", { name: "First" }).id).not.toBe(
			screen.getByRole("textbox", { name: "Second" }).id,
		);
	});

	it.each([true, false, "", [false]])("ignores an error of %j, which renders nothing", (error) => {
		render(
			<Field label="Title" error={error}>
				<Input />
			</Field>,
		);
		const input = screen.getByRole("textbox", { name: "Title" });
		expect(input.hasAttribute("aria-invalid")).toBe(false);
		expect(input.hasAttribute("aria-describedby")).toBe(false);
		expect(screen.queryByRole("alert")).toBeNull();
	});

	it("throws a clear error for more than one child", () => {
		const log = vi.spyOn(console, "error").mockImplementation(() => {});
		const two = [<Input key="a" />, <Input key="b" />] as unknown as React.ReactElement;
		expect(() => render(<Field label="Title">{two}</Field>)).toThrow(/single React element child/);
		log.mockRestore();
	});

	it("sets the native required attribute, and submits a required Select's", () => {
		const { container } = render(
			<form>
				<Field label="Title" required>
					<Input />
				</Field>
				<Field label="Role" required>
					<Select>
						<SelectTrigger>
							<SelectValue />
						</SelectTrigger>
					</Select>
				</Field>
			</form>,
		);
		expect(screen.getByRole("textbox", { name: /Title/ }).hasAttribute("required")).toBe(true);
		expect(container.querySelector("select")?.required).toBe(true);
	});

	it("focuses a Select on a label click without opening it", async () => {
		render(
			<Field label="Role">
				<Select>
					<SelectTrigger>
						<SelectValue />
					</SelectTrigger>
				</Select>
			</Field>,
		);
		await userEvent.click(screen.getByText("Role"));
		const trigger = screen.getByRole("combobox", { name: "Role" });
		expect(document.activeElement).toBe(trigger);
		expect(trigger.getAttribute("aria-expanded")).toBe("false");
	});

	it("puts the control before the label when horizontal, and a label click toggles it", async () => {
		render(
			<Field label="Agree" orientation="horizontal">
				<Checkbox />
			</Field>,
		);
		const checkbox = screen.getByRole("checkbox", { name: "Agree" });
		const label = screen.getByText("Agree");
		expect(checkbox.compareDocumentPosition(label)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
		await userEvent.click(label);
		expect(checkbox.getAttribute("aria-checked")).toBe("true");
	});
});

describe("Field's development warning", () => {
	afterEach(() => {
		vi.restoreAllMocks();
		vi.unstubAllEnvs();
	});
	const warnings = () => vi.spyOn(console, "warn").mockImplementation(() => {});

	it.each(controls)("is silent for $name", ({ control }) => {
		const warn = warnings();
		render(<Field label="Name">{control}</Field>);
		expect(warn).not.toHaveBeenCalled();
	});

	it("is silent for a custom control that passes the id on", () => {
		const warn = warnings();
		render(
			<Field label="Name">
				<Custom />
			</Field>,
		);
		expect(warn).not.toHaveBeenCalled();
	});

	it.each([
		[
			"a wrapped control",
			<div key="div">
				<input />
			</div>,
		],
		["a component that drops the id", <Dropped key="dropped" />],
	])("warns for %s", (_, child) => {
		const warn = warnings();
		render(<Field label="Name">{child}</Field>);
		expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining("not a control"));
	});

	it("is silent in production", () => {
		vi.stubEnv("NODE_ENV", "production");
		const warn = warnings();
		render(
			<Field label="Name">
				<div />
			</Field>,
		);
		expect(warn).not.toHaveBeenCalled();
	});
});

function Custom(props: { id?: string }) {
	return (
		<div>
			<input {...props} />
		</div>
	);
}

function Dropped() {
	return <input />;
}

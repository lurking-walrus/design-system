// Internal: how Field reaches a control it cannot clone (SelectTrigger). Not exported from the barrel.
import { createContext } from "react";

export interface FieldControlProps {
	id: string;
	"aria-describedby"?: string;
	"aria-invalid"?: true;
	"aria-required"?: true;
}

export const FieldContext = createContext<FieldControlProps | null>(null);

/** The field's wiring for a control, keeping the description ids the control already has. */
export function fieldControlProps(
	field: FieldControlProps,
	own: { "aria-describedby"?: string },
): FieldControlProps {
	const describedBy = [field["aria-describedby"], own["aria-describedby"]]
		.filter(Boolean)
		.join(" ");
	return describedBy ? { ...field, "aria-describedby": describedBy } : field;
}

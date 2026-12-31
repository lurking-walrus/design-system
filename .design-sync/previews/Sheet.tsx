import {
	Button,
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetHeader,
	SheetTitle,
} from "@kornorg/design-system";

export const Right = () => (
	<Sheet defaultOpen>
		<SheetContent side="right">
			<SheetHeader>
				<SheetTitle>Filter reports</SheetTitle>
				<SheetDescription>Choose which reports to show.</SheetDescription>
			</SheetHeader>
			<SheetClose asChild>
				<Button>Show reports</Button>
			</SheetClose>
		</SheetContent>
	</Sheet>
);

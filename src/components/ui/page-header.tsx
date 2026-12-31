import * as React from "react";
import { cn } from "@/lib/utils";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

interface TitleProps {
	title: React.ReactNode;
	description?: React.ReactNode;
	/** Buttons or links beside the title; below it on small screens. */
	actions?: React.ReactNode;
}

function TitleRow({
	title,
	description,
	actions,
	headingLevel,
	headingId,
	headingClassName,
}: TitleProps & { headingLevel: HeadingLevel; headingId?: string; headingClassName: string }) {
	const Heading = `h${headingLevel}` as const;
	return (
		<div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
			<div className="flex min-w-0 flex-col gap-1">
				<Heading id={headingId} className={cn("break-words text-foreground", headingClassName)}>
					{title}
				</Heading>
				{description != null && (
					<p className="max-w-prose text-sm text-muted-foreground">{description}</p>
				)}
			</div>
			{actions != null && (
				<div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
			)}
		</div>
	);
}

export interface PageHeaderProps extends Omit<React.ComponentProps<"div">, "title">, TitleProps {
	/** Shown above the title. */
	breadcrumb?: React.ReactNode;
	/** The title's heading level. Default 1. */
	headingLevel?: HeadingLevel;
}

/** The top of a page: its title, what it is for, and its main actions. */
export function PageHeader({
	title,
	description,
	actions,
	breadcrumb,
	headingLevel = 1,
	className,
	children,
	...props
}: PageHeaderProps) {
	return (
		<div className={cn("flex flex-col gap-2", className)} {...props}>
			{breadcrumb}
			<TitleRow
				title={title}
				description={description}
				actions={actions}
				headingLevel={headingLevel}
				headingClassName="text-2xl font-semibold tracking-tight"
			/>
			{children}
		</div>
	);
}

export interface PageSectionProps
	extends Omit<React.ComponentProps<"section">, "title">,
		TitleProps {
	/** The title's heading level. Default 2. */
	headingLevel?: HeadingLevel;
}

/** A titled part of a page. The title names the section for assistive technology. */
export function PageSection({
	title,
	description,
	actions,
	headingLevel = 2,
	className,
	children,
	...props
}: PageSectionProps) {
	const headingId = React.useId();
	return (
		<section
			aria-labelledby={headingId}
			className={cn("flex flex-col gap-4", className)}
			{...props}
		>
			<TitleRow
				title={title}
				description={description}
				actions={actions}
				headingLevel={headingLevel}
				headingId={headingId}
				headingClassName="text-lg font-semibold"
			/>
			{children}
		</section>
	);
}

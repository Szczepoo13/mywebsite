import { getCollection, type CollectionEntry } from "astro:content";

export type Project = CollectionEntry<"projects">;

export interface ProjectGroup {
	kind: "paper" | "competition" | "personal";
	title: string;
	/** Where the paper can be read (research groups only). */
	url?: string;
	projects: Project[];
}

// Within a group, an explicit `order` wins; projects without one keep their
// relative (date-sorted) position after the ordered ones.
const byOrder = (a: Project, b: Project) => {
	if (a.data.order != null && b.data.order != null) return a.data.order - b.data.order;
	if (a.data.order != null) return -1;
	if (b.data.order != null) return 1;
	return 0;
};

/**
 * Projects grouped the way the projects page shows them: one group per
 * research paper, then hackathons & competitions, then personal projects.
 */
export async function getProjectGroups(): Promise<ProjectGroup[]> {
	const projects = (await getCollection("projects")).sort(
		(a, b) => b.data.date.valueOf() - a.data.date.valueOf(),
	);

	const papers = new Map<string, { url?: string; projects: Project[] }>();
	for (const project of projects) {
		const paper = project.data.researchPaper;
		if (!paper) continue;
		const group = papers.get(paper) ?? { url: project.data.researchPaperUrl, projects: [] };
		group.projects.push(project);
		papers.set(paper, group);
	}

	const groups: ProjectGroup[] = [
		...[...papers.entries()].map(([title, group]) => ({
			kind: "paper" as const,
			title,
			url: group.url,
			projects: group.projects.sort(byOrder),
		})),
		{
			kind: "competition",
			title: "Hackathons & competitions",
			projects: projects
				.filter((p) => !p.data.researchPaper && p.data.competition)
				.sort(byOrder),
		},
		{
			kind: "personal",
			title: "Personal projects",
			projects: projects
				.filter((p) => !p.data.researchPaper && !p.data.competition)
				.sort(byOrder),
		},
	];
	return groups.filter((group) => group.projects.length > 0);
}

/** All projects in page order, for previous / next navigation. */
export async function getOrderedProjects(): Promise<Project[]> {
	return (await getProjectGroups()).flatMap((group) => group.projects);
}

/** One line saying where a project comes from, for headers and previews. */
export function projectContext(project: Project): string {
	if (project.data.researchPaper) return `Research paper: ${project.data.researchPaper}`;
	if (project.data.competition) return project.data.competition;
	return "Personal project";
}

export type Publication = CollectionEntry<"publications">;

export async function getPublications(): Promise<Publication[]> {
	return (await getCollection("publications")).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** A project tied to a published paper shows the paper's year, not its start year. */
export function projectYear(project: Project, publications: Publication[]): number {
	const paper = publications.find((p) => p.data.url && p.data.url === project.data.researchPaperUrl);
	return (paper?.data.date ?? project.data.date).getFullYear();
}

export interface ProjectSection {
	id: "research" | "comp" | "personal";
	title: string;
	projects: Project[];
}

/** The three sections the list views show: all paper groups merged into one. */
export async function getProjectSections(): Promise<ProjectSection[]> {
	const groups = await getProjectGroups();
	const sections: ProjectSection[] = [
		{ id: "research", title: "Peer-reviewed research", projects: groups.filter((g) => g.kind === "paper").flatMap((g) => g.projects) },
		{ id: "comp", title: "Hackathons & competitions", projects: groups.filter((g) => g.kind === "competition").flatMap((g) => g.projects) },
		{ id: "personal", title: "Personal projects", projects: groups.filter((g) => g.kind === "personal").flatMap((g) => g.projects) },
	];
	return sections.filter((s) => s.projects.length > 0);
}

/** Pages in menu order: Back/Forward fall back to these when there's no history. */
export const SITE_SEQUENCE = [
	{ href: "/", label: "Home" },
	{ href: "/projects/", label: "Projects" },
	{ href: "/publications/", label: "Publications" },
	{ href: "/writing/", label: "Writing" },
	{ href: "/contact/", label: "Contact" },
];

/** Link to the Projects folder of the paper a publication belongs to, e.g. /projects/?folder=paper-0. */
export async function paperFolderHref(publicationUrl: string | undefined): Promise<string | undefined> {
	if (!publicationUrl) return undefined;
	const papers = (await getProjectGroups()).filter((g) => g.kind === "paper");
	const i = papers.findIndex((g) => g.url === publicationUrl);
	return i >= 0 ? `/projects/?folder=paper-${i}` : undefined;
}

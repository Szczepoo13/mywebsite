import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const blog = defineCollection({
	loader: glob({ pattern: "**/*.md", base: "./src/content/blog" }),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		date: z.coerce.date(),
		// "personal" posts are mine; "nextrope" posts are the company blog.
		// A post gets its own local page unless it has an externalUrl (e.g. a
		// personal post published on Paragraph, or any Nextrope post), in which
		// case it only ever appears as an expandable summary linking out.
		source: z.enum(["personal", "nextrope"]).default("personal"),
		externalUrl: z.string().url().optional(),
		// Where an externalUrl post actually lives, e.g. "Nextrope" or "Paragraph".
		// Used for the "Read on {platform} →" link label.
		platform: z.string().optional(),
	}),
});

const projects = defineCollection({
	loader: glob({ pattern: "**/*.md", base: "./src/content/projects" }),
	schema: z.object({
		title: z.string(),
		description: z.string(),
		// Shorter version for the homepage tiles, shown in full there (no
		// truncation). Falls back to description.
		summary: z.string().optional(),
		date: z.coerce.date(),
		repo: z.string().url().optional(),
		url: z.string().url().optional(),
		tags: z.array(z.string()).default([]),
		// When set, groups this project with others sharing the same value into
		// a single "Research Paper" box on the projects index, instead of it
		// appearing as a standalone card.
		researchPaper: z.string().optional(),
		// Optional link (e.g. arXiv) the research paper's title points to.
		researchPaperUrl: z.string().url().optional(),
		// Where the paper stands, shown as a chip on the homepage tile.
		paperStatus: z.enum(["published"]).optional(),
		// Hackathon, incubator or competition the project was built for. Puts
		// it in the "Hackathons & competitions" group on the projects index.
		competition: z.string().optional(),
		// Placing or prize, shown as a chip next to the title (e.g. "1st place").
		award: z.string().optional(),
		// Short label for the Kind column when there's no paper or award chip.
		kind: z.string().optional(),
		// Id of the project this one is a part of: listed as its subfolder, right below it.
		parent: z.string().optional(),
		// Key results in a box above the write-up, for readers who stop there.
		inShort: z.array(z.object({ lead: z.string(), text: z.string() })).optional(),
		// Picture for the preview pane, when the write-up's first image is unreadable that small.
		preview: z.object({ src: z.string(), alt: z.string() }).optional(),
		// Overrides date-based sorting within a project's group/box on the
		// projects index. Lower numbers come first; unset projects keep their
		// date-sorted position after any ordered ones.
		order: z.number().optional(),
	}),
});

const publications = defineCollection({
	loader: glob({ pattern: "**/*.md", base: "./src/content/publications" }),
	schema: z.object({
		title: z.string(),
		authors: z.string(),
		venue: z.string(),
		date: z.coerce.date(),
		url: z.string().url().optional(),
		// Use one or the other: description for a short paragraph, highlights
		// for a tight bullet list of what the work technically consisted of.
		description: z.string().optional(),
		highlights: z.array(z.string()).optional(),
		tags: z.array(z.string()).default([]),
	}),
});

export const collections = { blog, projects, publications };

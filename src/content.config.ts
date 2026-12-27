import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const text = z.string().trim().min(1);
const lessons = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/lessons' }),
  schema: z.object({
    version: z.number().int().positive(),
    minutes: z.number().int().positive(),
    summary: text,
    term: text,
    english: text,
    definition: text,
    sources: z.array(z.object({ title: text, url: z.union([z.url({ protocol: /^https$/ }), z.string().regex(/^[\/]lessons[\/]m\d{2}[\/][a-z0-9-]+[\/]#[a-z0-9-]+$/)]) })).min(1),
  }),
});

export const collections = { lessons };

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '*.md' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    description: z.string().optional(),
    lead: z.string().optional(),
    cover: z.object({
      src: z.string().startsWith('/'),
      alt: z.string(),
    }).optional(),
    interactive: z.object({
      src: z.string().startsWith('/'),
      title: z.string(),
      description: z.string(),
      link: z.object({
        href: z.string().startsWith('/'),
        label: z.string(),
      }),
    }).optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };

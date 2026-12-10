import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const interactiveUrl = z.union([
  z.string().startsWith('/'),
  z.url({ protocol: /^https$/ }),
]);

const blog = defineCollection({
  loader: glob({ base: './src/content/blog', pattern: '*.md' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    description: z.string().optional(),
    lead: z.string().optional(),
    lang: z.enum(['en', 'zh-CN']).optional(),
    toc: z.boolean().default(false),
    benchmarkCanary: z.string().optional(),
    cover: z.object({
      src: z.string().startsWith('/'),
      alt: z.string(),
      fit: z.enum(['cover', 'contain']).optional(),
    }).optional(),
    interactive: z.object({
      src: interactiveUrl,
      title: z.string(),
      description: z.string(),
      link: z.object({
        href: interactiveUrl,
        label: z.string(),
      }),
    }).optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blog };

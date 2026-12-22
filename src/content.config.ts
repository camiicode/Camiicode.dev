import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';

import { workSchema } from './lib/work';

const work = defineCollection({
  loader: glob({ base: './src/content/work', pattern: '**/*.json' }),
  schema: workSchema,
});

export const collections = { work };

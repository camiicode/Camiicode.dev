export interface Stat {
  value: string;
  label: string;
}

export interface Project {
  name: string;
  slug: string;
  meta: string;
}

export const STATS: Stat[] = [
  { value: '8+', label: 'Years of experience' },
  { value: '5', label: 'Products in production' },
  { value: '4', label: 'Labs in development' },
];

export const FEATURED_PROJECTS: Project[] = [
  { name: 'Tomanote.app', slug: 'tomanote', meta: 'Product · AI · Web' },
  { name: 'AV Seguros', slug: 'av-seguros', meta: 'Platform · Full-Stack' },
  { name: 'Vera', slug: 'vera', meta: 'La voz de la verdad · Media' },
  { name: 'Joyería Londres', slug: 'joyeria-londres', meta: 'E-commerce · Retail' },
  { name: 'Spring Step', slug: 'spring-step', meta: 'E-commerce · Retail' },
];

export const STUDIO_PROJECTS: Project[] = [
  { name: 'Tomanote.app', slug: 'tomanote', meta: 'Active' },
  { name: 'Kajja', slug: 'kajja', meta: 'POS' },
  { name: 'Microcosm', slug: 'microcosm', meta: 'TS/JS God Simulator' },
  { name: 'Ormma', slug: 'ormma', meta: 'Artisanal Marketplace Colombia' },
];

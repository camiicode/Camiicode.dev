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
  { value: '8+', label: 'Años de experiencia' },
  { value: '5', label: 'Productos en producción' },
  { value: '4', label: 'Labs en desarrollo' },
];

export const FEATURED_PROJECTS: Project[] = [
  { name: 'Tomanote.app', slug: 'tomanote', meta: 'Producto · AI · Web' },
  { name: 'AV Seguros', slug: 'av-seguros', meta: 'Plataforma · Full-Stack' },
  { name: 'Vera', slug: 'vera', meta: 'La voz de la verdad · Media' },
  { name: 'Joyería Londres', slug: 'joyeria-londres', meta: 'E-commerce · Retail' },
  { name: 'Spring Step', slug: 'spring-step', meta: 'E-commerce · Retail' },
];

export const STUDIO_PROJECTS: Project[] = [
  { name: 'Tomanote.app', slug: 'tomanote', meta: 'Activo' },
  { name: 'Kajja', slug: 'kajja', meta: 'POS' },
  { name: 'Microcosm', slug: 'microcosm', meta: 'TS/JS God Simulator' },
  { name: 'Ormma', slug: 'ormma', meta: 'Artisanal Marketplace Colombia' },
];

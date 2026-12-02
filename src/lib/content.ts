export interface Stat {
  value: string;
  label: string;
}

export interface Project {
  name: string;
  meta: string;
}

export const STATS: Stat[] = [
  { value: '8+', label: 'Años de experiencia' },
  { value: '5', label: 'Productos en producción' },
  { value: '4', label: 'Labs en desarrollo' },
];

export const FEATURED_PROJECTS: Project[] = [
  { name: 'Tomanote.app', meta: 'Producto · AI · Web' },
  { name: 'AV Seguros', meta: 'Plataforma · Full-Stack' },
  { name: 'Vera', meta: 'La voz de la verdad · Media' },
  { name: 'Joyería Londres', meta: 'E-commerce · Retail' },
  { name: 'Spring Step', meta: 'E-commerce · Retail' },
];

export const STUDIO_PROJECTS: Project[] = [
  { name: 'Tomanote.app', meta: 'Activo' },
  { name: 'Kajja', meta: 'POS' },
  { name: 'Microcosm', meta: 'TS/JS God Simulator' },
  { name: 'Ormma', meta: 'Artisanal Marketplace Colombia' },
];

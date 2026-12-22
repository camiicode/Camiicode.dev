import manifest from '../../scripts/github-labels.json';

export interface GitHubLabel {
  name: string;
  color: string;
  description: string;
  category: 'type' | 'area' | 'priority' | 'status' | 'release';
}

export const GITHUB_LABEL_CATEGORIES = [
  'type',
  'area',
  'priority',
  'status',
  'release',
] as const;

export const githubLabels: GitHubLabel[] = manifest.labels as GitHubLabel[];

export default githubLabels;

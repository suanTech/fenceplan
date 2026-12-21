import { error } from '@sveltejs/kit';
export function load({ params }: { params: Record<string, string | undefined> }) {
  if (!['blank', 'example'].includes(params.mode ?? '')) error(404, 'Unknown project');
}

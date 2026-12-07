import { asset } from '$app/paths';
import { readProject } from '$lib/utils/projectValidation';

export const planUrl = () => asset('loft/loft46.openplan.json');

export async function publishedLoft(signal?: AbortSignal) {
  const response = await fetch(planUrl(), { cache: 'no-cache', signal });
  if (!response.ok) throw new Error('Не удалось загрузить файл помещения.');
  return readProject(await response.json());
}

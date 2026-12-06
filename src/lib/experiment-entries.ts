import { type CollectionEntry, getCollection } from 'astro:content';
import { defaultLocale } from '@/i18n';
import { pickExperimentVersions } from './experiments';

export type ExperimentEntry = CollectionEntry<'experiments'>;

/** Published experiments for `locale`: its own translations, falling back to the default locale's. */
export async function getExperiments(locale = defaultLocale): Promise<ExperimentEntry[]> {
  const entries = await getCollection('experiments', ({ data }) => !data.draft);
  return pickExperimentVersions(
    entries.map((entry) => ({ ...entry.data, entry })),
    locale,
    defaultLocale,
  ).map((version) => version.entry);
}

export async function getExperiment(slug: string, locale = defaultLocale): Promise<ExperimentEntry | undefined> {
  return (await getExperiments(locale)).find((entry) => entry.data.routeSlug === slug);
}

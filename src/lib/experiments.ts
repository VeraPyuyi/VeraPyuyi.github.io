/**
 * Pure helpers for the "experiments" section (一些实验): which version of each experiment a locale
 * shows, its catalogue number and how its status and log line read. The section's sky is the
 * Orion Nebula, so an experiment's status is told as a stage in a young star's life.
 */

export type ExperimentStatus = 'ongoing' | 'completed' | 'shelved';

export interface ExperimentVersion {
  translationKey: string;
  language: string;
  publishedAt: Date;
}

/**
 * One version per experiment for `locale`: its own translation when there is one, otherwise the
 * version in `fallbackLocale`, otherwise whichever exists. Newest first.
 */
export function pickExperimentVersions<T extends ExperimentVersion>(
  entries: readonly T[],
  locale: string,
  fallbackLocale: string,
): T[] {
  const byKey = new Map<string, T[]>();
  for (const entry of entries) byKey.set(entry.translationKey, [...(byKey.get(entry.translationKey) ?? []), entry]);
  const picked = [...byKey.values()].map(
    (versions) =>
      versions.find((version) => version.language === locale) ??
      versions.find((version) => version.language === fallbackLocale) ??
      versions[0],
  );
  return picked.sort(
    (a, b) => b.publishedAt.getTime() - a.publishedAt.getTime() || a.translationKey.localeCompare(b.translationKey),
  );
}

/** "EXP-01": numbered from the oldest experiment, so a number never changes when more arrive. */
export function experimentNumbers(entries: readonly ExperimentVersion[]): Map<string, string> {
  return new Map(
    [...entries]
      .sort((a, b) => a.publishedAt.getTime() - b.publishedAt.getTime() || a.translationKey.localeCompare(b.translationKey))
      .map((entry, index) => [entry.translationKey, `EXP-${String(index + 1).padStart(2, '0')}`]),
  );
}

/** A status as a stage of a star's life, and in plain words. */
export function experimentStatus(status: ExperimentStatus, locale: string): { stage: string; label: string } {
  const en = locale === 'en';
  if (status === 'completed') return en ? { stage: 'Ignited', label: 'completed' } : { stage: '已点燃', label: '已完成' };
  if (status === 'shelved') return en ? { stage: 'Brown dwarf', label: 'shelved' } : { stage: '褐矮星', label: '已搁置' };
  return en ? { stage: 'Protostar', label: 'ongoing' } : { stage: '原恒星', label: '进行中' };
}

export interface ExperimentMeasures {
  runs?: number;
  gpuHours?: number;
  compute?: string;
}

/** The log line under an experiment: "215 次训练运行 · 20.8 GPU 小时 · 1.0×10¹⁹ FLOPs". */
export function experimentLogLine({ runs, gpuHours, compute }: ExperimentMeasures, locale: string): string[] {
  const en = locale === 'en';
  return [
    runs === undefined ? '' : en ? `${runs} training runs` : `${runs} 次训练运行`,
    gpuHours === undefined ? '' : en ? `${gpuHours} GPU-hours` : `${gpuHours} GPU 小时`,
    compute?.trim() ?? '',
  ].filter(Boolean);
}

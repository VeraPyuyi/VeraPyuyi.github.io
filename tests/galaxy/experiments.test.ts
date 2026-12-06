import assert from 'node:assert/strict';
import test from 'node:test';
import { experimentLogLine, experimentNumbers, experimentStatus, pickExperimentVersions } from '../../src/lib/experiments';

const at = (day: number) => new Date(Date.UTC(2026, 11, day));

test('each locale gets its own version of an experiment, or the default-locale one', () => {
  const entries = [
    { translationKey: 'a', language: 'zh', publishedAt: at(1) },
    { translationKey: 'a', language: 'en', publishedAt: at(1) },
    { translationKey: 'b', language: 'zh', publishedAt: at(6) },
    { translationKey: 'c', language: 'en', publishedAt: at(3) },
  ];
  assert.deepEqual(
    pickExperimentVersions(entries, 'en', 'zh').map((entry) => `${entry.translationKey}:${entry.language}`),
    ['b:zh', 'c:en', 'a:en'],
  );
  assert.deepEqual(
    pickExperimentVersions(entries, 'zh', 'zh').map((entry) => `${entry.translationKey}:${entry.language}`),
    ['b:zh', 'c:en', 'a:zh'],
  );
});

test('experiments are numbered from the oldest, so numbers stay put', () => {
  const numbers = experimentNumbers([
    { translationKey: 'later', language: 'zh', publishedAt: at(9) },
    { translationKey: 'first', language: 'zh', publishedAt: at(2) },
  ]);
  assert.equal(numbers.get('first'), 'EXP-01');
  assert.equal(numbers.get('later'), 'EXP-02');
});

test("a status reads as a stage of a young star's life", () => {
  assert.deepEqual(experimentStatus('ongoing', 'zh'), { stage: '原恒星', label: '进行中' });
  assert.deepEqual(experimentStatus('completed', 'zh'), { stage: '已点燃', label: '已完成' });
  assert.deepEqual(experimentStatus('shelved', 'en'), { stage: 'Brown dwarf', label: 'shelved' });
});

test('the log line lists only the measures that were given', () => {
  assert.deepEqual(experimentLogLine({ runs: 215, gpuHours: 20.8, compute: '1.0×10¹⁹ FLOPs' }, 'zh'), [
    '215 次训练运行',
    '20.8 GPU 小时',
    '1.0×10¹⁹ FLOPs',
  ]);
  assert.deepEqual(experimentLogLine({ gpuHours: 3 }, 'en'), ['3 GPU-hours']);
});

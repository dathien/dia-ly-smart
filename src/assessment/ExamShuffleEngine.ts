import { QuestionItem, ShuffledVariant } from '../core/types';

export interface ShuffleOptions {
  numCodes: number;
  codeFormat: '3digits' | '4digits' | 'custom';
  customCodes?: string[];
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  shuffleTrueFalseSubItems: boolean;
  preserveSections: boolean;
  lockedQuestionIds?: string[];
  baseSeed?: number;
}

/**
 * Deterministic PRNG (Mulberry32) so every generated exam code is 100% reproducible by seed.
 */
function createSeededRng(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fisherYates<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function optionHasOrderDependency(text: string): boolean {
  return /(cả\s+[a-d]|tất cả các (ý|phương án)|a và b|không có phương án nào)/i.test(text);
}

/**
 * ExamShuffleEngine
 * Generates unique exam variants (2, 4, 6, 8, 12, 24, 40, or custom) using seeded Fisher-Yates,
 * preserving THPT sections, question clusters/shared passages, locked options, and generating
 * exact per-code answer keys from real permutation mappings.
 */
export function generateShuffledVariants(
  questions: QuestionItem[],
  opts: ShuffleOptions
): { variants: ShuffledVariant[]; warnings: string[] } {
  const warnings: string[] = [];
  const lockedSet = new Set(opts.lockedQuestionIds ?? []);
  const baseSeed = opts.baseSeed ?? 202601;

  // Generate unique exam codes
  const codes: string[] = [];
  if (opts.codeFormat === 'custom' && opts.customCodes && opts.customCodes.length >= opts.numCodes) {
    const uniqueCustom = Array.from(new Set(opts.customCodes.map((c) => c.trim()).filter(Boolean)));
    codes.push(...uniqueCustom.slice(0, opts.numCodes));
  } else {
    const start = opts.codeFormat === '4digits' ? 1001 : 101;
    for (let i = 0; i < opts.numCodes; i++) {
      codes.push(String(start + i));
    }
  }

  // Group by section (MCQ, True/False, Short Answer, Essay) to preserve official structure
  const sectionOrder: QuestionItem['type'][] = ['mcq', 'true_false', 'short_answer', 'essay', 'interactive'];
  const variants: ShuffledVariant[] = [];
  const seenSignatures = new Set<string>();

  for (let idx = 0; idx < codes.length; idx++) {
    const code = codes[idx];
    const seed = baseSeed + idx * 7919;
    const rng = createSeededRng(seed);

    const orderedQuestions: QuestionItem[] = [];

    if (opts.preserveSections) {
      for (const secType of sectionOrder) {
        const secItems = questions.filter((q) => q.type === secType);
        if (secItems.length === 0) continue;

        // Preserve cluster blocks together
        const blocks: QuestionItem[][] = [];
        const clusterMap = new Map<string, QuestionItem[]>();
        for (const item of secItems) {
          if (item.clusterId) {
            if (!clusterMap.has(item.clusterId)) {
              const arr: QuestionItem[] = [];
              clusterMap.set(item.clusterId, arr);
              blocks.push(arr);
            }
            clusterMap.get(item.clusterId)!.push(item);
          } else {
            blocks.push([item]);
          }
        }

        if (!opts.shuffleQuestions) {
          blocks.forEach((b) => orderedQuestions.push(...b));
        } else {
          // Keep locked questions at their fixed slot indices within the section
          const unlockedBlocks: QuestionItem[][] = [];
          const resultSlots: (QuestionItem[] | null)[] = blocks.map((b) => {
            const isLocked = b.some((q) => lockedSet.has(q.id));
            if (isLocked) return b;
            unlockedBlocks.push(b);
            return null;
          });
          const shuffledUnlocked = fisherYates(unlockedBlocks, rng);
          let uPtr = 0;
          for (let s = 0; s < resultSlots.length; s++) {
            const blk = resultSlots[s] ?? shuffledUnlocked[uPtr++];
            orderedQuestions.push(...blk);
          }
        }
      }
    } else {
      orderedQuestions.push(...(opts.shuffleQuestions ? fisherYates(questions, rng) : questions));
    }

    const optionMaps: Record<string, number[]> = {};
    const tfMaps: Record<string, number[]> = {};
    const answerKey: ShuffledVariant['answerKey'] = { mcq: {}, tf: {}, shortAnswer: {} };

    let mcqCounter = 0;
    let tfCounter = 0;
    let saCounter = 0;
    const letters = ['A', 'B', 'C', 'D'];

    for (const qItem of orderedQuestions) {
      if (qItem.type === 'mcq') {
        mcqCounter += 1;
        const optCount = qItem.options?.length ?? 4;
        const baseIndices = Array.from({ length: optCount }, (_, i) => i);
        const hasDependency = (qItem.options ?? []).some(optionHasOrderDependency);
        const hasManualLock = (qItem.lockedOptions?.length ?? 0) > 0;

        let map = baseIndices;
        if (opts.shuffleOptions && !hasDependency) {
          if (hasManualLock) {
            const lockedIdx = new Set(qItem.lockedOptions);
            const movable = baseIndices.filter((i) => !lockedIdx.has(i));
            const shuffledMovable = fisherYates(movable, rng);
            let mPtr = 0;
            map = baseIndices.map((i) => (lockedIdx.has(i) ? i : shuffledMovable[mPtr++]));
          } else {
            map = fisherYates(baseIndices, rng);
          }
        }
        optionMaps[qItem.id] = map;
        const origCorrect = qItem.correctOptionIndex ?? 0;
        const newPos = map.indexOf(origCorrect);
        answerKey.mcq[mcqCounter] = letters[newPos] ?? 'A';
      } else if (qItem.type === 'true_false') {
        tfCounter += 1;
        const subs = qItem.subItems ?? [];
        const baseIndices = subs.map((_, i) => i);
        let map = baseIndices;
        if (opts.shuffleTrueFalseSubItems && subs.length === 4) {
          const movable = baseIndices.filter((i) => !subs[i].locked);
          const shuffledMovable = fisherYates(movable, rng);
          let mPtr = 0;
          map = baseIndices.map((i) => (subs[i].locked ? i : shuffledMovable[mPtr++]));
        }
        tfMaps[qItem.id] = map;
        const tfAns = { a: 'S', b: 'S', c: 'S', d: 'S' };
        const labels: ('a' | 'b' | 'c' | 'd')[] = ['a', 'b', 'c', 'd'];
        map.forEach((origIdx, newIdx) => {
          const sub = subs[origIdx];
          if (sub && labels[newIdx]) {
            tfAns[labels[newIdx]] = sub.isCorrect ? 'Đ' : 'S';
          }
        });
        answerKey.tf[tfCounter] = tfAns;
      } else if (qItem.type === 'short_answer') {
        saCounter += 1;
        answerKey.shortAnswer[saCounter] = qItem.shortAnswerValue ?? '';
      }
    }

    const signature =
      orderedQuestions.map((q) => q.id).join('|') +
      '::' +
      Object.values(optionMaps)
        .map((m) => m.join(','))
        .join(';');

    if (seenSignatures.has(signature) && idx > 0) {
      warnings.push(
        `Mã đề ${code} trùng hoán vị với một mã trước do số câu hỏi hoặc phương án cho phép trộn còn ít.`
      );
    }
    seenSignatures.add(signature);

    variants.push({
      code,
      seed,
      questionOrder: orderedQuestions.map((q) => q.id),
      optionMaps,
      tfMaps,
      answerKey,
      needsUpdate: false,
    });
  }

  return { variants, warnings };
}

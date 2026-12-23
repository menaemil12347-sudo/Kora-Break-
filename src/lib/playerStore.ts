import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import {
  createEmptySolved,
  getRank,
  GUESS_WIN_POINTS,
  LIFELINE_COST,
  POINTS_PER_CORRECT,
  sanitizePlayerName,
  STREAK_BONUS_POINTS,
  type PlayerState,
  type QuizGameKey,
  type RankKey,
} from '@/lib/rank';

const BEST_FIELD: Record<QuizGameKey, 'bestCareer' | 'bestBool' | 'bestNumbers'> = {
  career: 'bestCareer',
  bool: 'bestBool',
  numbers: 'bestNumbers',
};

interface PlayerDoc {
  uid: string;
  name: string;
  points: number;
  rankKey: RankKey;
  bestCareer: number;
  bestBool: number;
  bestNumbers: number;
  bestGuess?: number;
}

interface SolvedDoc {
  userId: string;
  game: QuizGameKey;
  questionId: number;
  correct: boolean;
}

function solvedDocId(game: QuizGameKey, questionId: number): string {
  return `${game}_${questionId}`;
}

export async function loadPlayerFromCloud(uid: string): Promise<PlayerState | null> {
  const playerPath = `players/${uid}`;
  let playerSnap;
  try {
    playerSnap = await getDoc(doc(db, 'players', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, playerPath);
  }

  if (!playerSnap.exists()) {
    return null;
  }

  const data = playerSnap.data() as PlayerDoc;
  const solved = createEmptySolved();
  const solvedPath = `players/${uid}/solved`;

  try {
    const solvedQuery = query(
      collection(db, 'players', uid, 'solved'),
      where('userId', '==', uid),
      limit(1000)
    );
    const solvedSnap = await getDocs(solvedQuery);
    solvedSnap.forEach((d) => {
      const s = d.data() as SolvedDoc;
      if (s.game === 'career' || s.game === 'bool' || s.game === 'numbers') {
        if (typeof s.questionId === 'number' && !solved[s.game].includes(s.questionId)) {
          solved[s.game].push(s.questionId);
        }
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, solvedPath);
  }

  return {
    uid: data.uid,
    name: data.name,
    points: data.points,
    rankKey: getRank(data.points).key,
    bestScores: {
      career: data.bestCareer ?? 0,
      bool: data.bestBool ?? 0,
      numbers: data.bestNumbers ?? 0,
      guess: data.bestGuess ?? 0,
    },
    solved,
  };
}

export async function createPlayerInCloud(uid: string, rawName: string): Promise<PlayerState> {
  const name = sanitizePlayerName(rawName);
  const path = `players/${uid}`;
  const payload = {
    uid,
    name,
    points: 0,
    rankKey: 'rookie' as RankKey,
    bestCareer: 0,
    bestBool: 0,
    bestNumbers: 0,
    bestGuess: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'players', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    uid,
    name,
    points: 0,
    rankKey: 'rookie',
    bestScores: { career: 0, bool: 0, numbers: 0, guess: 0 },
    solved: createEmptySolved(),
  };
}

export async function updatePlayerNameInCloud(uid: string, rawName: string): Promise<string> {
  const name = sanitizePlayerName(rawName);
  const path = `players/${uid}`;

  try {
    await updateDoc(doc(db, 'players', uid), {
      name,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return name;
}

export async function recordAnswerInCloud(
  player: PlayerState,
  game: QuizGameKey,
  questionId: number,
  isCorrect: boolean
): Promise<PlayerState> {
  if (player.solved[game].includes(questionId)) {
    return player;
  }

  const nextPoints = isCorrect ? player.points + POINTS_PER_CORRECT : player.points;
  const nextRankKey = getRank(nextPoints).key;
  const key = solvedDocId(game, questionId);
  const path = `players/${player.uid}/solved/${key}`;

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'players', player.uid, 'solved', key), {
      userId: player.uid,
      game,
      questionId,
      correct: isCorrect,
      answeredAt: serverTimestamp(),
    });
    batch.update(doc(db, 'players', player.uid), {
      points: nextPoints,
      rankKey: nextRankKey,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return {
    ...player,
    points: nextPoints,
    rankKey: nextRankKey,
    solved: {
      ...player.solved,
      [game]: [...player.solved[game], questionId],
    },
  };
}

export async function recordBestScoreInCloud(
  player: PlayerState,
  game: QuizGameKey,
  roundScore: number
): Promise<PlayerState> {
  if (roundScore <= player.bestScores[game]) {
    return player;
  }

  const field = BEST_FIELD[game];
  const path = `players/${player.uid}`;

  try {
    await updateDoc(doc(db, 'players', player.uid), {
      [field]: roundScore,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return {
    ...player,
    bestScores: {
      ...player.bestScores,
      [game]: roundScore,
    },
  };
}

export async function recordGuessWinInCloud(player: PlayerState): Promise<PlayerState> {
  return recordOnlineWinInCloud(player, true);
}

export async function recordOnlineWinInCloud(
  player: PlayerState,
  updateGuessBest: boolean
): Promise<PlayerState> {
  const nextPoints = player.points + GUESS_WIN_POINTS;
  const nextRankKey = getRank(nextPoints).key;
  const nextBestGuess = updateGuessBest
    ? (player.bestScores.guess ?? 0) + GUESS_WIN_POINTS
    : player.bestScores.guess ?? 0;
  const path = `players/${player.uid}`;

  try {
    const payload: Record<string, unknown> = {
      points: nextPoints,
      rankKey: nextRankKey,
      updatedAt: serverTimestamp(),
    };
    if (updateGuessBest) {
      payload.bestGuess = nextBestGuess;
    }
    await updateDoc(doc(db, 'players', player.uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return {
    ...player,
    points: nextPoints,
    rankKey: nextRankKey,
    bestScores: {
      ...player.bestScores,
      guess: nextBestGuess,
    },
  };
}

export async function spendLifelineInCloud(player: PlayerState): Promise<PlayerState> {
  if (player.points < LIFELINE_COST) {
    return player;
  }
  const nextPoints = player.points - LIFELINE_COST;
  const nextRankKey = getRank(nextPoints).key;
  const path = `players/${player.uid}`;

  try {
    await updateDoc(doc(db, 'players', player.uid), {
      points: nextPoints,
      rankKey: nextRankKey,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return {
    ...player,
    points: nextPoints,
    rankKey: nextRankKey,
  };
}

export async function recordStreakBonusInCloud(player: PlayerState): Promise<PlayerState> {
  const nextPoints = player.points + STREAK_BONUS_POINTS;
  const nextRankKey = getRank(nextPoints).key;
  const path = `players/${player.uid}`;

  try {
    await updateDoc(doc(db, 'players', player.uid), {
      points: nextPoints,
      rankKey: nextRankKey,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return {
    ...player,
    points: nextPoints,
    rankKey: nextRankKey,
  };
}

export async function resetGameSolvedInCloud(
  uid: string,
  game: QuizGameKey,
  questionIds: number[]
): Promise<void> {
  if (questionIds.length === 0) return;

  const path = `players/${uid}/solved`;
  try {
    const chunkSize = 400;
    for (let i = 0; i < questionIds.length; i += chunkSize) {
      const chunk = questionIds.slice(i, i + chunkSize);
      const batch = writeBatch(db);
      for (const qId of chunk) {
        batch.delete(doc(db, 'players', uid, 'solved', solvedDocId(game, qId)));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

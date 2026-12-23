import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { boolQuestions, careerQuestions, numbersQuestions, pickRound } from '@/data/questions';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import type { GameKey, PlayerState } from '@/lib/rank';

export type RoomStatus = 'waiting' | 'selecting' | 'playing' | 'finished';
export type RoomMoveKind = 'question' | 'wrong_guess' | 'win';

export interface RoomDoc {
  code: string;
  mode: GameKey;
  status: RoomStatus;
  hostUid: string;
  hostName: string;
  hostReady: boolean;
  hostScore: number;
  hostProgress: number;
  hostDone: boolean;
  guestUid: string | null;
  guestName: string | null;
  guestReady: boolean;
  guestScore: number;
  guestProgress: number;
  guestDone: boolean;
  turnUid: string | null;
  winnerUid: string | null;
  isDraw: boolean;
  roundQuestionIds: number[];
  moveCount: number;
  pendingKind: 'question' | 'guess' | null;
  pendingActorUid: string | null;
  pendingQuestionId: string | null;
  pendingGuessedPlayerId: number | null;
  pendingLabel: string | null;
  lastMoveActorUid: string | null;
  lastMoveKind: RoomMoveKind | null;
  lastMoveLabel: string | null;
  lastMoveAnswer: boolean | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface RoomMoveDoc {
  index: number;
  hostUid: string;
  guestUid: string;
  actorUid: string;
  responderUid: string;
  kind: RoomMoveKind;
  questionId?: string;
  guessedPlayerId?: number;
  label: string;
  answer: boolean;
  answeredAt?: Timestamp;
}

export const ROOM_QUIZ_SIZE = 8;

export function isValidRoomCode(code: string): boolean {
  return /^[0-9]{5}$/.test(code.trim());
}

export function normalizeRoomCode(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 5);
}

export function generateRoomCode(): string {
  return String(Math.floor(10000 + Math.random() * 90000));
}

export function buildRoomInviteUrl(code: string): string {
  if (typeof window === 'undefined') return `?room=${code}`;
  return `${window.location.origin}${window.location.pathname}?room=${code}`;
}

export function getRoomModeLabel(mode: GameKey): string {
  switch (mode) {
    case 'guess':
      return 'تخمين لاعب الخصم';
    case 'career':
      return 'خمن اللاعب من مسيرته';
    case 'bool':
      return 'أسرار الكورة: صح أم خطأ';
    case 'numbers':
      return 'تحدي الأرقام والبطولات';
  }
}

function pickRoomQuestionIds(mode: GameKey): number[] {
  if (mode === 'guess') return [];
  if (mode === 'career') return pickRound(careerQuestions, ROOM_QUIZ_SIZE).map((q) => q.id);
  if (mode === 'bool') return pickRound(boolQuestions, ROOM_QUIZ_SIZE).map((q) => q.id);
  return pickRound(numbersQuestions, ROOM_QUIZ_SIZE).map((q) => q.id);
}

function clip(text: string, maxLen: number): string {
  return text.trim().slice(0, maxLen);
}

export async function createOnlineRoom(host: PlayerState, mode: GameKey): Promise<RoomDoc> {
  const roundQuestionIds = pickRoomQuestionIds(mode);

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const code = generateRoomCode();
    const ref = doc(db, 'rooms', code);
    let existsAlready = false;
    try {
      const snap = await getDoc(ref);
      existsAlready = snap.exists();
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `rooms/${code}`);
    }
    if (existsAlready) continue;

    const payload = {
      code,
      mode,
      status: 'waiting' as RoomStatus,
      hostUid: host.uid,
      hostName: host.name,
      hostReady: false,
      hostScore: 0,
      hostProgress: 0,
      hostDone: false,
      guestUid: null,
      guestName: null,
      guestReady: false,
      guestScore: 0,
      guestProgress: 0,
      guestDone: false,
      turnUid: null,
      winnerUid: null,
      isDraw: false,
      roundQuestionIds,
      moveCount: 0,
      pendingKind: null,
      pendingActorUid: null,
      pendingQuestionId: null,
      pendingGuessedPlayerId: null,
      pendingLabel: null,
      lastMoveActorUid: null,
      lastMoveKind: null,
      lastMoveLabel: null,
      lastMoveAnswer: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(ref, payload);
      return payload as unknown as RoomDoc;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `rooms/${code}`);
    }
  }

  throw new Error('تعذر توليد كود غرفة متاح، حاول مرة أخرى.');
}

export async function joinOnlineRoom(rawCode: string, guest: PlayerState): Promise<RoomDoc> {
  const code = normalizeRoomCode(rawCode);
  if (!isValidRoomCode(code)) {
    throw new Error('اكتب كود غرفة صحيح مكون من ٥ أرقام.');
  }

  const ref = doc(db, 'rooms', code);
  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `rooms/${code}`);
  }

  if (!snap.exists()) {
    throw new Error('لا توجد غرفة بهذا الكود. تأكد من الأرقام الخمسة.');
  }

  const data = snap.data() as RoomDoc;
  if (data.hostUid === guest.uid || data.guestUid === guest.uid) {
    return data;
  }

  if (data.status !== 'waiting' || data.guestUid !== null) {
    throw new Error('هذه الغرفة ممتلئة أو بدأت بالفعل.');
  }

  const nextStatus: RoomStatus = data.mode === 'guess' ? 'selecting' : 'playing';
  const nextTurnUid = data.mode === 'guess' ? data.hostUid : null;

  try {
    await updateDoc(ref, {
      guestUid: guest.uid,
      guestName: guest.name,
      status: nextStatus,
      turnUid: nextTurnUid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${code}`);
  }

  return {
    ...data,
    guestUid: guest.uid,
    guestName: guest.name,
    status: nextStatus,
    turnUid: nextTurnUid,
  };
}

export async function cancelWaitingRoom(code: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'rooms', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `rooms/${code}`);
  }
}

export function subscribeRoom(
  code: string,
  onData: (room: RoomDoc | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `rooms/${code}`;
  return onSnapshot(
    doc(db, 'rooms', code),
    (snap) => {
      onData(snap.exists() ? (snap.data() as RoomDoc) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeRoomMoves(
  code: string,
  myUid: string,
  isHost: boolean,
  onData: (moves: RoomMoveDoc[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `rooms/${code}/moves`;
  const q = query(
    collection(db, 'rooms', code, 'moves'),
    where(isHost ? 'hostUid' : 'guestUid', '==', myUid),
    limit(200)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as RoomMoveDoc)
        .sort((a, b) => b.index - a.index);
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function lockGuessSecretInRoom(
  code: string,
  myUid: string,
  playerId: number
): Promise<void> {
  const roomRef = doc(db, 'rooms', code);
  const secretRef = doc(db, 'rooms', code, 'secrets', myUid);

  try {
    await runTransaction(db, async (tx) => {
      const roomSnap = await tx.get(roomRef);
      if (!roomSnap.exists()) throw new Error('الغرفة لم تعد موجودة.');
      const room = roomSnap.data() as RoomDoc;
      if (room.status !== 'selecting') {
        throw new Error('انتظر حتى ينضم خصمك للغرفة أولاً.');
      }

      const isHost = room.hostUid === myUid;
      const nextHostReady = isHost ? true : room.hostReady;
      const nextGuestReady = isHost ? room.guestReady : true;
      const bothReady = nextHostReady && nextGuestReady;

      tx.set(secretRef, {
        ownerId: myUid,
        playerId,
        updatedAt: serverTimestamp(),
      });

      tx.update(roomRef, {
        [isHost ? 'hostReady' : 'guestReady']: true,
        status: bothReady ? 'playing' : 'selecting',
        turnUid: bothReady ? room.hostUid : room.turnUid,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `rooms/${code}/secrets/${myUid}`);
  }
}

export async function readRoomSecret(code: string, ownerUid: string): Promise<number | null> {
  const path = `rooms/${code}/secrets/${ownerUid}`;
  try {
    const snap = await getDoc(doc(db, 'rooms', code, 'secrets', ownerUid));
    if (!snap.exists()) return null;
    const data = snap.data() as { playerId?: number };
    return typeof data.playerId === 'number' ? data.playerId : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function submitGuessPendingAction(
  code: string,
  actorUid: string,
  action:
    | { kind: 'question'; questionId: string; label: string }
    | { kind: 'guess'; guessedPlayerId: number; label: string }
): Promise<void> {
  const path = `rooms/${code}`;
  try {
    await updateDoc(doc(db, 'rooms', code), {
      pendingKind: action.kind,
      pendingActorUid: actorUid,
      pendingQuestionId: action.kind === 'question' ? clip(action.questionId, 80) : null,
      pendingGuessedPlayerId: action.kind === 'guess' ? action.guessedPlayerId : null,
      pendingLabel: clip(action.label, 160),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function resolveGuessPendingAction(
  room: RoomDoc,
  responderUid: string,
  answer: boolean
): Promise<void> {
  if (!room.pendingKind || !room.pendingActorUid || !room.pendingLabel || !room.guestUid) return;

  const nextIndex = room.moveCount + 1;
  const moveKind: RoomMoveKind =
    room.pendingKind === 'question' ? 'question' : answer ? 'win' : 'wrong_guess';
  const label = clip(room.pendingLabel, 160);
  const path = `rooms/${room.code}/moves/move_${nextIndex}`;

  const movePayload: Record<string, unknown> = {
    index: nextIndex,
    hostUid: room.hostUid,
    guestUid: room.guestUid,
    actorUid: room.pendingActorUid,
    responderUid,
    kind: moveKind,
    label,
    answer,
    answeredAt: serverTimestamp(),
  };

  if (room.pendingKind === 'question' && room.pendingQuestionId) {
    movePayload.questionId = clip(room.pendingQuestionId, 80);
  }
  if (room.pendingKind === 'guess' && room.pendingGuessedPlayerId !== null) {
    movePayload.guessedPlayerId = room.pendingGuessedPlayerId;
  }

  const batch = writeBatch(db);
  batch.set(doc(db, 'rooms', room.code, 'moves', `move_${nextIndex}`), movePayload);
  batch.update(doc(db, 'rooms', room.code), {
    pendingKind: null,
    pendingActorUid: null,
    pendingQuestionId: null,
    pendingGuessedPlayerId: null,
    pendingLabel: null,
    moveCount: nextIndex,
    lastMoveActorUid: room.pendingActorUid,
    lastMoveKind: moveKind,
    lastMoveLabel: label,
    lastMoveAnswer: answer,
    turnUid: moveKind === 'win' ? null : responderUid,
    status: moveKind === 'win' ? 'finished' : 'playing',
    winnerUid: moveKind === 'win' ? room.pendingActorUid : null,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateQuizRoomProgress(
  code: string,
  myUid: string,
  nextScore: number,
  nextProgress: number,
  isDone: boolean
): Promise<void> {
  const roomRef = doc(db, 'rooms', code);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) return;
      const room = snap.data() as RoomDoc;
      if (room.status !== 'playing') return;

      const isHost = room.hostUid === myUid;
      const hostScore = isHost ? Math.max(room.hostScore, nextScore) : room.hostScore;
      const guestScore = isHost ? room.guestScore : Math.max(room.guestScore, nextScore);
      const hostProgress = isHost ? Math.max(room.hostProgress, nextProgress) : room.hostProgress;
      const guestProgress = isHost
        ? room.guestProgress
        : Math.max(room.guestProgress, nextProgress);
      const hostDone = isHost ? isDone : room.hostDone;
      const guestDone = isHost ? room.guestDone : isDone;
      const bothDone = hostDone && guestDone;

      let status: RoomStatus = 'playing';
      let winnerUid: string | null = null;
      let isDraw = false;

      if (bothDone) {
        status = 'finished';
        if (hostScore > guestScore) winnerUid = room.hostUid;
        else if (guestScore > hostScore) winnerUid = room.guestUid;
        else isDraw = true;
      }

      const updatePayload: Record<string, unknown> = {
        status,
        winnerUid,
        isDraw,
        updatedAt: serverTimestamp(),
      };

      if (isHost) {
        updatePayload.hostScore = hostScore;
        updatePayload.hostProgress = hostProgress;
        updatePayload.hostDone = hostDone;
      } else {
        updatePayload.guestScore = guestScore;
        updatePayload.guestProgress = guestProgress;
        updatePayload.guestDone = guestDone;
      }

      tx.update(roomRef, updatePayload);
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${code}`);
  }
}

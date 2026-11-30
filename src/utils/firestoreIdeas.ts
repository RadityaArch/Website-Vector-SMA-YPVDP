import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import type { IdeaItem } from '../types.ts';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import {
  sanitizeIdeaInput,
  sortIdeasByTopUpvotes,
} from './firestoreValidation.ts';

export type IdeaVoteChoice = 'up' | 'down' | null;

const VOTE_STORAGE_KEY = 'vector_idea_votes_v1';

export function computeNextVoteCounts(params: {
  upvotes: number;
  downvotes: number;
  currentVote: IdeaVoteChoice;
  targetVote: 'up' | 'down';
}): {
  nextVote: IdeaVoteChoice;
  upvotes: number;
  downvotes: number;
  netScore: number;
} {
  let nextUp = Math.max(0, Math.trunc(params.upvotes));
  let nextDown = Math.max(0, Math.trunc(params.downvotes));
  let nextVote: IdeaVoteChoice;

  if (params.currentVote === params.targetVote) {
    nextVote = null;
    if (params.targetVote === 'up') {
      nextUp = Math.max(0, nextUp - 1);
    } else {
      nextDown = Math.max(0, nextDown - 1);
    }
  } else if (params.currentVote === null) {
    nextVote = params.targetVote;
    if (params.targetVote === 'up') {
      nextUp += 1;
    } else {
      nextDown += 1;
    }
  } else {
    nextVote = params.targetVote;
    if (params.targetVote === 'up') {
      nextDown = Math.max(0, nextDown - 1);
      nextUp += 1;
    } else {
      nextUp = Math.max(0, nextUp - 1);
      nextDown += 1;
    }
  }

  return {
    nextVote,
    upvotes: nextUp,
    downvotes: nextDown,
    netScore: nextUp - nextDown,
  };
}

export function loadUserIdeaVotes(): Record<string, 'up' | 'down'> {
  try {
    const raw = window.localStorage.getItem(VOTE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<string, 'up' | 'down'> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v === 'up' || v === 'down') {
        clean[k] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveUserIdeaVote(
  ideaId: string,
  vote: IdeaVoteChoice
): Record<string, 'up' | 'down'> {
  const current = loadUserIdeaVotes();
  if (vote === null) {
    delete current[ideaId];
  } else {
    current[ideaId] = vote;
  }
  try {
    window.localStorage.setItem(VOTE_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Ignore restricted iframe storage errors
  }
  return current;
}

export function subscribeIdeas(
  onUpdate: (ideas: IdeaItem[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'ideas'), where('visibility', '==', 'public'));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: IdeaItem[] = snapshot.docs.map((snapDoc) => {
        const d = snapDoc.data();
        const ts = d.createdAt as Timestamp | undefined;
        const createdAtMs =
          ts && typeof ts.toMillis === 'function' ? ts.toMillis() : Date.now();
        const upvotes = typeof d.upvotes === 'number' ? d.upvotes : 0;
        const downvotes = typeof d.downvotes === 'number' ? d.downvotes : 0;
        return {
          id: String(d.id || snapDoc.id),
          authorName: String(d.authorName || 'Anonim'),
          description: String(d.description || ''),
          upvotes,
          downvotes,
          netScore:
            typeof d.netScore === 'number' ? d.netScore : upvotes - downvotes,
          createdAtMs,
        };
      });
      onUpdate(sortIdeasByTopUpvotes(list));
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, 'ideas');
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function createIdeaInFirestore(
  authorName: string,
  description: string
): Promise<IdeaItem> {
  const safe = sanitizeIdeaInput(authorName, description);
  const rand = Math.random().toString(36).slice(2, 7);
  const id = `idea-${Date.now()}-${rand}`;

  try {
    await setDoc(doc(db, 'ideas', id), {
      visibility: 'public',
      id,
      authorName: safe.authorName,
      description: safe.description,
      upvotes: 0,
      downvotes: 0,
      netScore: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `ideas/${id}`);
  }

  return {
    id,
    authorName: safe.authorName,
    description: safe.description,
    upvotes: 0,
    downvotes: 0,
    netScore: 0,
    createdAtMs: Date.now(),
  };
}

export async function voteIdeaInFirestore(
  ideaId: string,
  currentVote: IdeaVoteChoice,
  targetVote: 'up' | 'down'
): Promise<{
  nextVote: IdeaVoteChoice;
  upvotes: number;
  downvotes: number;
  netScore: number;
}> {
  const ref = doc(db, 'ideas', ideaId);
  let result: {
    nextVote: IdeaVoteChoice;
    upvotes: number;
    downvotes: number;
    netScore: number;
  } = {
    nextVote: currentVote,
    upvotes: 0,
    downvotes: 0,
    netScore: 0,
  };

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) {
        throw new Error('Ide tidak ditemukan atau sudah dihapus.');
      }
      const data = snap.data();
      const upvotes = typeof data.upvotes === 'number' ? data.upvotes : 0;
      const downvotes = typeof data.downvotes === 'number' ? data.downvotes : 0;
      result = computeNextVoteCounts({
        upvotes,
        downvotes,
        currentVote,
        targetVote,
      });
      tx.update(ref, {
        upvotes: result.upvotes,
        downvotes: result.downvotes,
        netScore: result.netScore,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `ideas/${ideaId}`);
  }

  return result;
}

export async function deleteIdeaFromFirestore(ideaId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'ideas', ideaId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `ideas/${ideaId}`);
  }
}

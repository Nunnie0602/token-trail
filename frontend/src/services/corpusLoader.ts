import classicCorpus from "../data/classic.json";
import { enrichCorpus, materializeStubNode } from "./corpusEnricher";
import type { Corpus, GameMode, TokenFood } from "../types/game";

const CORPUS_MAP: Record<GameMode, Corpus> = {
  classic: enrichCorpus(classicCorpus as Corpus),
};

export function loadCorpus(mode: GameMode): Corpus {
  return CORPUS_MAP[mode];
}

export function pickInitialToken(mode: GameMode): { token_id: string; text: string } {
  const corpus = loadCorpus(mode);
  const index = Math.floor(Math.random() * corpus.initial_tokens.length);
  return corpus.initial_tokens[index];
}

export function getNextTokens(
  mode: GameMode,
  nodeId: string,
): TokenFood[] | null {
  const corpus = loadCorpus(mode);
  const node = materializeStubNode(corpus, nodeId) ?? corpus.nodes[nodeId];
  if (!node) {
    return null;
  }
  return node.next.map((token) => ({ ...token }));
}

export function validateCorpus(mode: GameMode): boolean {
  const corpus = loadCorpus(mode);
  return Object.values(corpus.nodes).every((node) => node.next.length === 4);
}

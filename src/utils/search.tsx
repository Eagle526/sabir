import React from 'react';

/**
 * Splits a search query into lowercase tokens.
 */
export const getSearchTokens = (query: string): string[] => {
  return query.toLowerCase().trim().split(/\s+/).filter(t => t.length > 0);
};

/**
 * Checks if a target string matches all tokens in a search query.
 */
export const fuzzyMatch = (target: string, tokens: string[]): boolean => {
  if (tokens.length === 0) return true;
  const lowerTarget = target.toLowerCase();
  return tokens.every(token => lowerTarget.includes(token));
};

/**
 * Highlights matches in a text string.
 */
export const HighlightMatches: React.FC<{ text: string; query: string }> = ({ text, query }) => {
  if (!query.trim()) return <>{text}</>;

  const tokens = getSearchTokens(query);
  if (tokens.length === 0) return <>{text}</>;

  // Escape special characters for regex
  const escapedTokens = tokens.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escapedTokens.join('|')})`, 'gi');
  const parts = text.split(regex);

  return (
    <>
      {parts.map((part, i) => (
        regex.test(part) ? (
          <mark key={i} className="bg-emerald-100 text-emerald-900 font-bold rounded-sm px-0.5 border-b border-emerald-300">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      ))}
    </>
  );
};

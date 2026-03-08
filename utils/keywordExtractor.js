const STOP_WORDS = new Set([
  "a", "an", "the", "and", "or", "but", "in", "on", "at", "to", "for",
  "of", "with", "by", "from", "is", "are", "was", "were", "be", "been",
  "have", "has", "had", "do", "does", "did", "will", "would", "could",
  "should", "may", "might", "shall", "can", "need", "dare", "ought",
  "used", "it", "its", "this", "that", "these", "those", "we", "you",
  "he", "she", "they", "our", "your", "their", "my", "his", "her",
  "all", "any", "both", "each", "few", "more", "most", "other", "some",
  "such", "no", "not", "only", "own", "same", "so", "than", "too",
  "very", "just", "about", "above", "after", "as", "before", "between",
  "during", "including", "into", "through", "throughout", "up", "upon",
  "while", "also", "how", "what", "when", "where", "who", "which", "why",
  // Job description generic words
  "role", "join", "team", "company", "location", "duration", "stipend",
  "month", "months", "looking", "passionate", "assist", "based", "per",
  "new", "get", "use", "make", "work", "working", "job", "position",
  "candidate", "applicant", "apply", "please", "must", "ability",
  "strong", "good", "great", "excellent", "etc", "well", "like",
  "help", "using", "within", "across", "related", "following", "least",
  "including", "plus", "bonus", "offer", "perks", "responsibilities",
  "requirements", "preferred", "nice", "equivalent", "years", "year",
  "intern", "internship", "full", "time", "part", "hybrid", "remote",
  "office", "000", "labs", "lab", "designing", "implementing", "conduct",
  "latest", "papers", "large", "reviews", "training", "datasets",
  "cutting", "edge", "letter", "recommendation", "placement", "offer",
  "mention", "techminds", "bangalore", "india"
]);

const extractKeywords = (text, limit = 40) => {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  const freq = {};
  words.forEach((w) => { freq[w] = (freq[w] || 0) + 1; });

  return Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([word]) => word);
};

const findMatchedKeywords = (resumeText, keywords) => {
  const lower = resumeText.toLowerCase();
  return keywords.filter((kw) => lower.includes(kw.toLowerCase()));
};

const findMissingKeywords = (resumeText, keywords) => {
  const lower = resumeText.toLowerCase();
  return keywords.filter((kw) => !lower.includes(kw.toLowerCase()));
};

module.exports = { extractKeywords, findMatchedKeywords, findMissingKeywords };

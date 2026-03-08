const { extractKeywords, findMissingKeywords, findMatchedKeywords } = require("../utils/keywordExtractor");
const Groq = require("groq-sdk");

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const matchSkillsWithAI = async (resumeSkills, resumeText, jobText) => {
  try {
    const prompt = `You are a resume skill matcher. Given a list of resume skills and a job description, determine which skills match (including synonyms, abbreviations, related terms).

Resume Skills: ${[...new Set(resumeSkills)].join(", ")}

Job Description (first 1500 chars): ${jobText.slice(0, 1500)}

Rules:
- "React" matches "ReactJS", "React.js"
- "JS" matches "JavaScript"
- "Node" matches "Node.js", "NodeJS"
- ".NET" matches "C#", "ASP.NET"
- Apply same logic for ALL fields (marketing, finance, design, etc.)
- "SEO" matches "Search Engine Optimization"
- "PPC" matches "Pay Per Click", "Paid Ads"
- "P&L" matches "Profit and Loss", "Financial Management"

Respond ONLY with valid JSON, no markdown, no explanation:
{
  "matchedSkills": ["skill1", "skill2"],
  "missingSkills": ["skill3", "skill4"],
  "jdSkillsNotInResume": ["skill5", "skill6"]
}`;

    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 500,
      temperature: 0.1,
    });

    const raw = response.choices[0]?.message?.content?.trim() || "{}";
    const clean = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(clean);

    return {
      matchedSkills: parsed.matchedSkills || [],
      missingSkills: [...new Set([...(parsed.missingSkills || []), ...(parsed.jdSkillsNotInResume || [])])],
    };
  } catch (err) {
    console.error("AI skill matching failed, falling back:", err.message);
    return fallbackSkillMatch(resumeSkills, jobText);
  }
};

const fallbackSkillMatch = (resumeSkills, jobText) => {
  const jobLower = jobText.toLowerCase();
  const matchedSkills = resumeSkills.filter(s => jobLower.includes(s.toLowerCase()));
  const missingSkills = resumeSkills.filter(s => !jobLower.includes(s.toLowerCase()));
  return { matchedSkills, missingSkills };
};

const calculateATSScore = async (resumeText, jobText, resumeData) => {
  try {
    const jobKeywords = extractKeywords(jobText, 40);
    const matchedKeywords = findMatchedKeywords(resumeText, jobKeywords);
    const missingKeywords = findMissingKeywords(resumeText, jobKeywords);

    const keywordScore = Math.round(
      (matchedKeywords.length / Math.max(jobKeywords.length, 1)) * 100
    );

    const resumeSkills = (resumeData?.skills || []).map(s => s.trim()).filter(Boolean);

    const { matchedSkills, missingSkills } = await matchSkillsWithAI(
      resumeSkills, resumeText, jobText
    );

    const skillsScore = Math.min(
      100,
      Math.round((matchedSkills.length / Math.max(matchedSkills.length + missingSkills.length, 1)) * 100)
    );

    const experienceScore = _scoreExperience(resumeText, jobText);
    const formattingScore = _scoreFormatting(resumeText);

    const overallScore = Math.round(
      keywordScore * 0.4 +
      skillsScore * 0.3 +
      experienceScore * 0.2 +
      formattingScore * 0.1
    );

    return {
      overallScore, keywordScore, skillsScore, experienceScore, formattingScore,
      matchedKeywords, missingKeywords, matchedSkills, missingSkills,
    };
  } catch (error) {
    throw error;
  }
};

const _scoreExperience = (resumeText, jobText) => {
  const experienceTerms = ["years", "experience", "worked", "developed", "led", "managed", "built"];
  const jobLower = jobText.toLowerCase();
  const resumeLower = resumeText.toLowerCase();
  const jobTermsFound = experienceTerms.filter(t => jobLower.includes(t));
  const resumeTermsFound = jobTermsFound.filter(t => resumeLower.includes(t));
  return Math.round((resumeTermsFound.length / Math.max(jobTermsFound.length, 1)) * 100);
};

const _scoreFormatting = (resumeText) => {
  const sections = ["education", "experience", "skills", "projects", "summary"];
  const lower = resumeText.toLowerCase();
  const found = sections.filter(s => lower.includes(s));
  return Math.round((found.length / sections.length) * 100);
};

module.exports = { calculateATSScore };

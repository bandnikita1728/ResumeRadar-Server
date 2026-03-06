const Groq = require("groq-sdk");

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

const parseResumeWithAI = async (resumeText) => {
  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [{
      role: "user",
      content: `You are a professional resume parser. Extract information from the resume text and return ONLY valid JSON (no markdown):
{
  "name": "", "email": "", "phone": "", "summary": "",
  "skills": [],
  "experience": [{ "title": "", "company": "", "duration": "", "bullets": [] }],
  "education": [{ "degree": "", "institution": "", "year": "" }],
  "projects": [{ "name": "", "description": "", "technologies": [] }]
}
Resume text: ${resumeText.substring(0, 4000)}`
    }],
    temperature: 0.1,
  });
  const text = response.choices[0].message.content.trim().replace(/```json|```/g, "");
  return JSON.parse(text);
};

const parseJobDescriptionWithAI = async (jobText) => {
  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [{
      role: "user",
      content: `Extract key information from this job description and return ONLY valid JSON (no markdown):
{
  "title": "", "skills": [], "requirements": [], "responsibilities": []
}
Job Description: ${jobText.substring(0, 2000)}`
    }],
    temperature: 0.1,
  });
  const text = response.choices[0].message.content.trim().replace(/```json|```/g, "");
  return JSON.parse(text);
};

const improveResumeWithAI = async (resumeText, missingKeywords = [], jobTitle = "") => {
  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [{
      role: "user",
      content: `You are an expert resume writer. Improve the following resume by:
1. Strengthening bullet points with action verbs and quantifiable results
2. Removing weak phrases like "responsible for"
3. Adding these missing keywords where relevant: ${missingKeywords.join(", ")}
4. Targeting this job title: ${jobTitle}
Return the fully improved resume text only.

Resume:
${resumeText.substring(0, 4000)}`
    }],
    temperature: 0.5,
  });
  return response.choices[0].message.content.trim();
};

const tailorResumeForJob = async (resumeText, jobDescription) => {
  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [{
      role: "user",
      content: `Tailor the resume to match the job description. Insert relevant keywords, rewrite bullet points to align with requirements, ensure ATS compatibility.

Job Description:
${jobDescription.substring(0, 2000)}

Resume:
${resumeText.substring(0, 3000)}

Return only the tailored resume text.`
    }],
    temperature: 0.4,
  });
  return response.choices[0].message.content.trim();
};

const chatWithCopilot = async (messages, resumeContext, jobDescText) => {
  const hasJD = jobDescText && jobDescText.trim().length > 0;

  const systemPrompt = `You are ResumeRadar AI Copilot, an expert career coach and resume writer.

${hasJD ? `You have BOTH the candidate's resume AND the job description. Your primary job is to:
1. Identify gaps between the resume and JD — skills missing, experience mismatch, wrong domain
2. Be honest if the resume is a poor fit (e.g. a software engineer applying for HR)
3. Give specific, actionable suggestions to bridge the gap or pivot the resume
4. Point out exactly which JD requirements are NOT met by the resume` : "You have the candidate's resume. Give general improvement advice."}

Always respond in a clean, structured format using:
- **Bold** for section headers
- Bullet points for lists
- Short paragraphs (2-3 lines max)

When suggesting resume edits, use this format:
**CHANGE:** [section name]
**BEFORE:** [original text]
**AFTER:** [improved text]
**WHY:** [brief reason]

${hasJD ? `
--- JOB DESCRIPTION ---
${jobDescText.substring(0, 2000)}
--- END JD ---
` : ""}

--- CANDIDATE'S RESUME ---
${resumeContext ? resumeContext.substring(0, 3000) : "No resume uploaded yet."}
--- END RESUME ---`;

  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    messages: [
      { role: "system", content: systemPrompt },
      ...messages.slice(-10).map(m => ({ role: m.role, content: m.content })),
    ],
    temperature: 0.6,
  });
  const reply = response.choices[0].message.content.trim();
  return { reply, updatedResume: null };
};

module.exports = {
  parseResumeWithAI,
  parseJobDescriptionWithAI,
  improveResumeWithAI,
  tailorResumeForJob,
  chatWithCopilot,
};
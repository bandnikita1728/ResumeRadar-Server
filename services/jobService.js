const axios = require("axios");

const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;
const RAPIDAPI_HOST = process.env.RAPIDAPI_HOST || "jsearch.p.rapidapi.com";

const buildSearchQuery = (skills = [], filters = {}) => {
  const topSkills = skills.slice(0, 4).join(" ");
  const jobType = filters.type && filters.type !== "all" ? filters.type : "";
  const base = topSkills || "software developer";
  return `${base} ${jobType}`.trim();
};

const calculateMatchScore = (resumeSkills = [], jobText = "") => {
  if (!resumeSkills.length || !jobText) return 50;
  const jobLower = jobText.toLowerCase();
  const matched = resumeSkills.filter((skill) => jobLower.includes(skill.toLowerCase()));
  const score = Math.round((matched.length / resumeSkills.length) * 100);
  return Math.min(99, Math.max(10, score));
};

const KNOWN_SKILLS = [
  "JavaScript", "TypeScript", "Python", "Java", "Go", "Rust", "C++", "C#",
  "React", "Next.js", "Vue", "Angular", "Svelte",
  "Node.js", "Express", "Django", "FastAPI", "Spring",
  "MongoDB", "PostgreSQL", "MySQL", "Redis", "Elasticsearch",
  "AWS", "GCP", "Azure", "Docker", "Kubernetes", "Terraform",
  "TensorFlow", "PyTorch", "Scikit-learn", "NLP", "LLM", "OpenAI",
  "GraphQL", "REST", "gRPC", "Kafka", "RabbitMQ",
  "Git", "CI/CD", "Linux", "Agile", "Scrum",
  "HTML", "CSS", "Tailwind", "Figma", "SQL"
];

const extractSkillsFromJob = (jobText = "") => {
  const lower = jobText.toLowerCase();
  return KNOWN_SKILLS.filter((skill) => lower.includes(skill.toLowerCase()));
};

const normalizeJobType = (employmentType = "") => {
  const t = employmentType.toLowerCase();
  if (t.includes("intern")) return "internship";
  if (t.includes("part")) return "parttime";
  if (t.includes("contract") || t.includes("freelance")) return "contract";
  return "fulltime";
};

const isRemote = (job) => {
  return (
    job.job_is_remote ||
    (job.job_city || "").toLowerCase().includes("remote") ||
    (job.job_description || "").toLowerCase().includes("fully remote") ||
    (job.job_description || "").toLowerCase().includes("work from home")
  );
};

const formatSalary = (job) => {
  const min = job.job_min_salary;
  const max = job.job_max_salary;
  const period = job.job_salary_period;
  if (!min && !max) return "Not specified";
  const fmt = (n) => {
    if (n >= 1000) return `$${(n / 1000).toFixed(0)}k`;
    return `$${n}`;
  };
  if (min && max) return `${fmt(min)} - ${fmt(max)}${period ? "/" + period.toLowerCase() : ""}`;
  if (min) return `From ${fmt(min)}`;
  if (max) return `Up to ${fmt(max)}`;
};

const detectPlatform = (job) => {
  const via = (job.job_via || "").toLowerCase();
  const publisher = (job.job_publisher || "").toLowerCase();
  const combined = via + " " + publisher;
  if (combined.includes("linkedin")) return { platform: "LinkedIn", platformIcon: "linkedin" };
  if (combined.includes("indeed")) return { platform: "Indeed", platformIcon: "indeed" };
  if (combined.includes("glassdoor")) return { platform: "Glassdoor", platformIcon: "glassdoor" };
  if (combined.includes("wellfound") || combined.includes("angel")) return { platform: "Wellfound", platformIcon: "wellfound" };
  if (combined.includes("naukri")) return { platform: "Naukri", platformIcon: "naukri" };
  if (combined.includes("internshala")) return { platform: "Internshala", platformIcon: "internshala" };
  return { platform: job.job_publisher || "Job Board", platformIcon: "default" };
};

const getJobRecommendations = async (skills = [], filters = {}) => {
  if (!RAPIDAPI_KEY) {
    console.error("RAPIDAPI_KEY is missing from .env");
    throw new Error("Job service not configured. Please set RAPIDAPI_KEY in .env");
  }

  const query = buildSearchQuery(skills, filters);
  const location = filters.location || "";

  const buildParams = (q) => {
    const p = { query: q, num_pages: "1", page: "1" };
    if (filters.type === "remote") p.remote_jobs_only = "true";
    if (location) p.query = `${q} in ${location}`;
    return p;
  };

  const query2 = skills[0] ? `${skills[0]} developer` : "software engineer";

  let rawJobs = [];

  try {
    const res1 = await axios.get("https://jsearch.p.rapidapi.com/search", {
  params: buildParams(query),
  headers: {
    "X-RapidAPI-Key": RAPIDAPI_KEY,
    "X-RapidAPI-Host": RAPIDAPI_HOST,
  },
  timeout: 20000,
});

await new Promise(r => setTimeout(r, 1500)); // wait 1.5s between calls

const res2 = await axios.get("https://jsearch.p.rapidapi.com/search", {
  params: buildParams(query2),
  headers: {
    "X-RapidAPI-Key": RAPIDAPI_KEY,
    "X-RapidAPI-Host": RAPIDAPI_HOST,
  },
  timeout: 20000,
});

    const jobs1 = res1.data?.data || [];
    const jobs2 = res2.data?.data || [];

    const seen = new Set();
    rawJobs = [...jobs1, ...jobs2].filter((job) => {
      if (seen.has(job.job_id)) return false;
      seen.add(job.job_id);
      return true;
    });

  } catch (err) {
    console.error("JSearch API error:", err?.response?.data || err.message);
    try {
      const fallback = await axios.get("https://jsearch.p.rapidapi.com/search", {
        params: { query: "software developer", num_pages: "1", page: "1" },
        headers: {
          "X-RapidAPI-Key": RAPIDAPI_KEY,
          "X-RapidAPI-Host": RAPIDAPI_HOST,
        },
        timeout: 20000,
      });
      rawJobs = fallback.data?.data || [];
    } catch (fallbackErr) {
      console.error("Fallback JSearch error:", fallbackErr.message);
      return [];
    }
  }

  const jobs = rawJobs.map((job) => {
    const jobText = [
      job.job_title || "",
      job.job_description || "",
      job.job_highlights?.Qualifications?.join(" ") || "",
      job.job_highlights?.Responsibilities?.join(" ") || "",
    ].join(" ");

    const matchScore = calculateMatchScore(skills, jobText);
    const requiredSkills = extractSkillsFromJob(jobText);
    const { platform, platformIcon } = detectPlatform(job);
    const type = normalizeJobType(job.job_employment_type || "");
    const remote = isRemote(job);

    const searchQuery = encodeURIComponent(`${job.job_title} ${job.employer_name}`);
    const realApplyUrls = {
      LinkedIn: `https://www.linkedin.com/jobs/search/?keywords=${searchQuery}`,
      Indeed: `https://www.indeed.com/jobs?q=${searchQuery}`,
      Wellfound: `https://wellfound.com/jobs?q=${searchQuery}`,
      Internshala: `https://internshala.com/jobs/${encodeURIComponent((job.job_title || "").toLowerCase().replace(/ /g, "-"))}-jobs`,
      Naukri: `https://www.naukri.com/${encodeURIComponent((job.job_title || "").toLowerCase().replace(/ /g, "-"))}-jobs`,
    };

    return {
      id: job.job_id || Math.random().toString(36).substring(2, 10),
      title: job.job_title || "Software Engineer",
      company: job.employer_name || "Company",
      companyLogo: job.employer_logo || null,
      location: remote
        ? "Remote"
        : [job.job_city, job.job_state, job.job_country].filter(Boolean).join(", ") || "Not specified",
      platform,
      platformIcon,
      type: remote ? "remote" : type,
      salary: formatSalary(job),
      requiredSkills: requiredSkills.length > 0 ? requiredSkills : skills.slice(0, 5),
      matchedSkills: skills.filter((s) => jobText.toLowerCase().includes(s.toLowerCase())),
      postedAt: job.job_posted_at_datetime_utc || new Date().toISOString(),
      applyUrl: realApplyUrls[platform] || job.job_apply_link || "#",
      matchScore,
      isEasyApply: job.job_apply_is_direct || false,
      description: job.job_description ? job.job_description.slice(0, 300) + "..." : "",
    };
  });

  const filtered =
    filters.type && filters.type !== "all"
      ? jobs.filter((j) => j.type === filters.type || j.type === "remote")
      : jobs;

  return filtered.sort((a, b) => b.matchScore - a.matchScore);
};

module.exports = { getJobRecommendations };

const { calculateATSScore } = require("../services/atsService");

describe("ATS Scoring Service", () => {
  
  const sampleResume = `
    John Doe - Software Engineer
    Skills: JavaScript, React, Node.js, MongoDB, Express, Git, Docker
    Experience: 2 years of experience developing web applications
    Built and developed multiple React projects
    Education: Bachelor's in Computer Science
    Projects: E-commerce platform using React and Node.js
    Summary: Experienced full stack developer
  `;

  const sampleJD = `
    We are looking for a Software Engineer with experience in:
    Required Skills: JavaScript, React, Node.js, MongoDB, Express
    Requirements: 2+ years of experience
    Responsibilities: Build and develop web applications
    Education: Bachelor's degree required
  `;

  const resumeData = {
    skills: ["JavaScript", "React", "Node.js", "MongoDB", "Express", "Git", "Docker"]
  };

  test("should return all required score fields", async () => {
    const result = await calculateATSScore(sampleResume, sampleJD, resumeData);
    
    expect(result).toHaveProperty("overallScore");
    expect(result).toHaveProperty("keywordScore");
    expect(result).toHaveProperty("skillsScore");
    expect(result).toHaveProperty("experienceScore");
    expect(result).toHaveProperty("formattingScore");
    expect(result).toHaveProperty("matchedKeywords");
    expect(result).toHaveProperty("missingKeywords");
    expect(result).toHaveProperty("matchedSkills");
    expect(result).toHaveProperty("missingSkills");
  });

  test("scores should be between 0 and 100", async () => {
    const result = await calculateATSScore(sampleResume, sampleJD, resumeData);
    
    expect(result.overallScore).toBeGreaterThanOrEqual(0);
    expect(result.overallScore).toBeLessThanOrEqual(100);
    expect(result.keywordScore).toBeGreaterThanOrEqual(0);
    expect(result.keywordScore).toBeLessThanOrEqual(100);
    expect(result.skillsScore).toBeGreaterThanOrEqual(0);
    expect(result.skillsScore).toBeLessThanOrEqual(100);
  });

  test("should give high score when resume matches job description", async () => {
    const result = await calculateATSScore(sampleResume, sampleJD, resumeData);
    expect(result.overallScore).toBeGreaterThan(50);
  });

  test("should give low keyword score when resume does not match JD", async () => {
    const unrelevantResume = `
      Chef with experience in cooking Italian cuisine
      Skills: Cooking, Baking, Food preparation
      Education: Culinary school
    `;
    const result = await calculateATSScore(unrelevantResume, sampleJD, { skills: ["Cooking"] });
    expect(result.keywordScore).toBeLessThan(50);
  });

  test("matched keywords should exist in resume text", async () => {
    const result = await calculateATSScore(sampleResume, sampleJD, resumeData);
    
    result.matchedKeywords.forEach((keyword) => {
      expect(sampleResume.toLowerCase()).toContain(keyword.toLowerCase());
    });
  });

  test("matched skills should be a subset of resume skills", async () => {
    const result = await calculateATSScore(sampleResume, sampleJD, resumeData);
    
    result.matchedSkills.forEach((skill) => {
      expect(resumeData.skills.map(s => s.toLowerCase())).toContain(skill.toLowerCase());
    });
  });

  test("should handle empty resume gracefully", async () => {
    const result = await calculateATSScore("", sampleJD, {});
    expect(result.overallScore).toBeGreaterThanOrEqual(0);
    expect(result.overallScore).toBeLessThanOrEqual(100);
  });

  test("should give full formatting score when all sections present", async () => {
    const fullResume = `
      Summary: Experienced developer
      Experience: 3 years
      Skills: JavaScript, React
      Education: Bachelor of Science
      Projects: Built e-commerce app
    `;
    const result = await calculateATSScore(fullResume, sampleJD, resumeData);
    expect(result.formattingScore).toBeGreaterThanOrEqual(80);
  });

});

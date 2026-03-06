const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");

const parseResume = async (buffer, mimetype) => {
  if (mimetype === "application/pdf") {
    const data = await pdfParse(buffer);
    return data.text;
  }

  if (
    mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
    mimetype === "application/msword"
  ) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  throw new Error("Unsupported file type");
};

const getFileType = (mimetype) => {
  if (mimetype === "application/pdf") return "pdf";
  if (mimetype === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return "docx";
  if (mimetype === "application/msword") return "doc";
  return "unknown";
};

module.exports = { parseResume, getFileType };

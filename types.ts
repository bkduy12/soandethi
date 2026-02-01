
export interface Part1Question {
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface Part2SubItem {
  text: string;
  isCorrect: boolean;
}

export interface Part2Question {
  question: string;
  items: Part2SubItem[];
  explanation: string;
}

export interface Part3Question {
  question: string;
  answer: string;
  explanation: string;
}

export interface Part4Question {
  question: string;
  outline: string;
  keyPoints: string[];
  gradingScale: string;
}

export interface ExamVersion {
  code: string;
  parts: {
    part1: Part1Question[];
    part2: Part2Question[];
    part3: Part3Question[];
    part4: Part4Question[];
  };
}

export interface ExamConfig {
  numPart1: number;
  numPart2: number;
  numPart3: number;
  numPart4: number;
  numVersions: number;
  codeLength: 3 | 4;
  showSolutions: boolean;
  examScope: string; // New field for Lesson Name / Page Range
}

export interface GeneratedExamsResponse {
  exams: ExamVersion[];
}

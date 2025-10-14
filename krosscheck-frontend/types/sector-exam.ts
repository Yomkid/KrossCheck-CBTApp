export interface Sector {
  id: string;
  name: string;
}

export interface Exam {
  id: string;
  title: string;
}

export interface SectorExam {
  id: string;
  sector: { id: string; name: string };
  exam: { id: string; title: string };
}

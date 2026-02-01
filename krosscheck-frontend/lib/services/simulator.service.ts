// lib/services/simulator.service.ts
import apiClient from '@/lib/api/client';
import {
  StartSimulatorDto,
  StartSimulatorResponse,
  SimulatorSession,
  SimulatorQuestionsResponse,
  SubmitAnswerResponse,
  SimulatorResult,
  SimulatorReview,
  PauseStatus,
  SimulatorAvailability,
  SectorExam,
  Sector
} from '@/lib/types/simulator';

export interface SubmitAnswerDto {
  questionId: string;
  response: any;
}

export interface FlagQuestionDto {
  questionId: string;
  isFlagged: boolean;
}

export const simulatorService = {
  // =============== SESSION MANAGEMENT ===============
  
  /**
   * Start a new simulator session
   */
  async start(dto: StartSimulatorDto): Promise<StartSimulatorResponse> {
    const res = await apiClient.post('/simulator/start', dto);
    return res.data;
  },

  /**
   * Get active simulator sessions
   */
  async getActiveSessions(): Promise<SimulatorSession[]> {
    const res = await apiClient.get('/simulator/active');
    return res.data;
  },

  /**
   * Get simulator session details
   */
  async getSession(simulatorId: string): Promise<SimulatorSession> {
    const res = await apiClient.get(`/simulator/${simulatorId}`);
    return res.data;
  },

  /**
   * Get simulator history with pagination
   */
  async getHistory(page = 1, limit = 10, sectorId?: string) {
    const res = await apiClient.get('/simulator/history', {
      params: { page, limit, sectorId }
    });
    return res.data;
  },

  /**
   * Get user analytics
   */
  async getAnalytics() {
    const res = await apiClient.get('/simulator/analytics');
    return res.data;
  },

  /**
   * Cancel an in-progress simulator
   */
  async cancel(simulatorId: string) {
    const res = await apiClient.delete(`/simulator/${simulatorId}`);
    return res.data;
  },

  // =============== QUESTIONS & ANSWERS ===============
  
  /**
   * Get all questions for simulator
   */
  async getQuestions(simulatorId: string): Promise<SimulatorQuestionsResponse> {
    const res = await apiClient.get(`/simulator/${simulatorId}/questions`);
    return res.data;
  },

  /**
   * Submit answer for a question
   */
  async submitAnswer(
    simulatorId: string,
    dto: SubmitAnswerDto
  ): Promise<SubmitAnswerResponse> {
    const res = await apiClient.post(`/simulator/${simulatorId}/answer`, dto);
    return res.data;
  },

  /**
   * Flag/unflag a question
   */
  async flagQuestion(simulatorId: string, dto: FlagQuestionDto) {
    const res = await apiClient.post(`/simulator/${simulatorId}/flag`, dto);
    return res.data;
  },

  /**
   * Get all flagged questions
   */
  async getFlaggedQuestions(simulatorId: string) {
    const res = await apiClient.get(`/simulator/${simulatorId}/flagged`);
    return res.data;
  },

  // =============== SUBMISSION & RESULTS ===============
  
  /**
   * Submit completed simulator
   */
  async submit(simulatorId: string): Promise<SimulatorResult> {
    const res = await apiClient.post(`/simulator/${simulatorId}/submit`);
    return res.data;
  },

  /**
   * Get simulator results
   */
  async getResults(simulatorId: string): Promise<SimulatorResult> {
    const res = await apiClient.get(`/simulator/${simulatorId}/results`);
    return res.data;
  },

  /**
   * Get simulator review with correct answers
   */
  async getReview(simulatorId: string): Promise<SimulatorReview> {
    const res = await apiClient.get(`/simulator/${simulatorId}/review`);
    return res.data;
  },

  // =============== PAUSE/RESUME ===============
  
  /**
   * Pause simulator session
   */
  async pause(simulatorId: string, reason?: string) {
    const res = await apiClient.post(`/simulator/${simulatorId}/pause`, { reason });
    return res.data;
  },

  /**
   * Resume paused simulator
   */
  async resume(simulatorId: string) {
    const res = await apiClient.post(`/simulator/${simulatorId}/resume`);
    return res.data;
  },

  /**
   * Get pause status
   */
  async getPauseStatus(simulatorId: string): Promise<PauseStatus> {
    const res = await apiClient.get(`/simulator/${simulatorId}/pause-status`);
    return res.data;
  },

  // =============== FEATURES ===============
  
  /**
   * Toggle practice mode
   */
  async togglePracticeMode(simulatorId: string, practiceMode: boolean) {
    const res = await apiClient.patch(`/simulator/${simulatorId}/practice-mode`, {
      practiceMode
    });
    return res.data;
  },

  /**
   * Report violation
   */
  async reportViolation(simulatorId: string, type: string, details?: any) {
    const res = await apiClient.post(`/simulator/${simulatorId}/violation`, {
      type,
      details
    });
    return res.data;
  },

  // =============== CERTIFICATES ===============
  
  /**
   * Download certificate PDF
   */
  async downloadCertificate(simulatorId: string) {
    const res = await apiClient.get(`/simulator/${simulatorId}/certificate`, {
      responseType: 'blob'
    });
    
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `certificate-${simulatorId.substring(0, 8)}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  },

  /**
   * Preview certificate
   */
  async previewCertificate(simulatorId: string) {
    const res = await apiClient.get(`/simulator/${simulatorId}/certificate/preview`, {
      responseType: 'blob'
    });
    
    const url = window.URL.createObjectURL(new Blob([res.data]));
    window.open(url, '_blank');
  },

  /**
   * Verify certificate
   */
  async verifyCertificate(simulatorId: string) {
    const res = await apiClient.get(`/simulator/verify-certificate/${simulatorId}`);
    return res.data;
  },

  // =============== SECTOR & EXAMS ===============
  
  /**
   * Check simulator availability for sector
   */
  async checkAvailability(sectorId: string): Promise<SimulatorAvailability> {
    const res = await apiClient.get(`/simulator/sector/${sectorId}/availability`);
    return res.data;
  },

  /**
   * Get available exams for sector
   */
  async getSectorExams(sectorId: string): Promise<SectorExam[]> {
    const res = await apiClient.get(`/simulator/sector/${sectorId}/exams`);
    return res.data;
  },

  /**
   * Get difficulty presets
   */
  async getDifficultyPresets() {
    const res = await apiClient.get('/simulator/difficulty-presets');
    return res.data;
  },

  /**
   * Start from template
   */
  async startFromTemplate(templateId: string) {
    const res = await apiClient.post(`/simulator/start-from-template/${templateId}`);
    return res.data;
  },

  // =============== SECTORS (PUBLIC) ===============
  
  /**
   * Get all sectors (you might already have this in another service)
   */
  async getSectors(): Promise<Sector[]> {
    const res = await apiClient.get('/sectors');
    return res.data;
  }
};
export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number,
    public code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const handleApiError = (error: any): never => {
  if (error.response) {
    // The request was made and the server responded with a status code
    // that falls out of the range of 2xx
    throw new ApiError(
      error.response.data?.message || 'An error occurred',
      error.response.status,
      error.response.data?.code
    );
  } else if (error.request) {
    // The request was made but no response was received
    throw new ApiError('Network error. Please check your connection.');
  } else {
    // Something happened in setting up the request that triggered an Error
    throw new ApiError(error.message || 'An unexpected error occurred');
  }
};
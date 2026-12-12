import axios from 'axios';

export interface ParsedApiError {
  status: number | null;
  message: string;
  isUnauthorized: boolean;
  isConflict: boolean;
  isNetworkError: boolean;
}

interface FastApiValidationError {
  msg?: string;
  loc?: Array<string | number>;
}

/**
 * Extracts a safe, user-friendly error message from Axios or unknown errors
 * without exposing raw stack traces or internal backend details.
 */
export function parseApiError(error: unknown, fallbackMessage = 'Something went wrong. Please try again.'): ParsedApiError {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? null;
    const isNetworkError = !error.response;

    if (isNetworkError) {
      return {
        status: null,
        message: 'Unable to reach the DeepSpace server. Check your connection and try again.',
        isUnauthorized: false,
        isConflict: false,
        isNetworkError: true,
      };
    }

    const data = error.response?.data as { detail?: string | FastApiValidationError[] } | undefined;
    let detailMessage: string | undefined;

    if (typeof data?.detail === 'string') {
      detailMessage = data.detail;
    } else if (Array.isArray(data?.detail) && data.detail.length > 0) {
      detailMessage = data.detail
        .map((item) => item.msg)
        .filter((msg): msg is string => Boolean(msg))
        .join(' ');
    }

    if (status === 401) {
      return {
        status,
        message: detailMessage || 'Please sign in to access this feature.',
        isUnauthorized: true,
        isConflict: false,
        isNetworkError: false,
      };
    }

    if (status === 409) {
      return {
        status,
        message: detailMessage || 'This paper is already in your library.',
        isUnauthorized: false,
        isConflict: true,
        isNetworkError: false,
      };
    }

    if (status && status >= 500) {
      return {
        status,
        message: detailMessage || 'The server encountered a temporary issue. Please try again.',
        isUnauthorized: false,
        isConflict: false,
        isNetworkError: false,
      };
    }

    return {
      status,
      message: detailMessage || fallbackMessage,
      isUnauthorized: false,
      isConflict: false,
      isNetworkError: false,
    };
  }

  if (error instanceof Error && error.message) {
    return {
      status: null,
      message: error.message,
      isUnauthorized: false,
      isConflict: false,
      isNetworkError: false,
    };
  }

  return {
    status: null,
    message: fallbackMessage,
    isUnauthorized: false,
    isConflict: false,
    isNetworkError: false,
  };
}

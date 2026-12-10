import axios from 'axios';

/**
 * Pulls a readable message out of a failed API request. Nest puts the reason in
 * `message`, which is a string array when validation fails.
 *
 * @param error the error thrown by an ApiClient call
 * @param fallback the message to use when the error has none
 * @returns the backend's message, or the fallback
 */

export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      { message?: string | string[] } | undefined;
    const message = data?.message;
    if (Array.isArray(message) && message.length > 0) {
      return message.join('. ');
    }
    if (typeof message === 'string' && message.length > 0) {
      return message;
    }
  }
  return fallback;
}

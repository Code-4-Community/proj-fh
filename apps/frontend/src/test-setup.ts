/**
 * Runs before every frontend test file.
 * jsdom doesn't provide TextEncoder and TextDecoder, which React Router needs,
 * so this supplies Node's built-in versions.
 */
import { TextDecoder, TextEncoder } from 'util';

Object.assign(global, { TextDecoder, TextEncoder });
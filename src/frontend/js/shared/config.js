const isLiveServer =
  window.location.port === '5500' &&
  (window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost');

const sameHostOrigin =
  window.location.origin && window.location.origin !== 'null'
    ? window.location.origin
    : 'http://localhost:5255';

export const API_BASE_URL = isLiveServer
  ? 'http://localhost:5255/api'
  : `${sameHostOrigin}/api`;
export const TOKEN_KEY = 'hm_token';
export const USER_KEY = 'hm_user';
export const MOCKED_PREFIXES = [];

import { useSyncExternalStore } from 'react';

const tokenKey = 'access_token';
const sessionEvent = 'foodpt:session';

export function getAccessToken() {
    return localStorage.getItem(tokenKey);
}

export function setAccessToken(token) {
    if (token) localStorage.setItem(tokenKey, token);
    else localStorage.removeItem(tokenKey);

    localStorage.removeItem('username');
    window.dispatchEvent(new Event(sessionEvent));
}

function subscribe(callback) {
    window.addEventListener(sessionEvent, callback);
    window.addEventListener('storage', callback);
    return () => {
        window.removeEventListener(sessionEvent, callback);
        window.removeEventListener('storage', callback);
    };
}

export function useAccessToken() {
    return useSyncExternalStore(subscribe, getAccessToken);
}

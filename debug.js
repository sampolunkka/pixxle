export const Debug = {
    enabled: new URL(window.location.href).searchParams.has('debug'),
    log(...args) {
        if (Debug.enabled) console.log(...args);
    }
};

export function readAudioDurationSec(file: File): Promise<number> {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const audio = new Audio();
        audio.preload = "metadata";
        audio.onloadedmetadata = () => {
            URL.revokeObjectURL(url);
            if (!Number.isFinite(audio.duration) || audio.duration <= 0) {
                reject(new Error("Could not read audio duration"));
                return;
            }
            resolve(Math.max(1, Math.round(audio.duration)));
        };
        audio.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("Could not read audio duration"));
        };
        audio.src = url;
    });
}

export const QUERY_REGISTRY = {
    auth: {
        me: ["admin", "auth", "me"] as const,
    },
    metrics: {
        growth: (range: string) =>
            ["admin", "metrics", "growth", range] as const,
    },
    users: {
        list: (params?: Record<string, unknown>) =>
            ["admin", "users", "list", params] as const,
        detail: (id: string) => ["admin", "users", id] as const,
        tracks: (id: string, params?: Record<string, unknown>) =>
            ["admin", "users", id, "tracks", params] as const,
        playlists: (id: string, params?: Record<string, unknown>) =>
            ["admin", "users", id, "playlists", params] as const,
        albums: (id: string, params?: Record<string, unknown>) =>
            ["admin", "users", id, "albums", params] as const,
        feedClips: (id: string, params?: Record<string, unknown>) =>
            ["admin", "users", id, "feed-clips", params] as const,
    },
    contests: {
        list: (params?: Record<string, unknown>) =>
            ["admin", "contests", "list", params] as const,
        detail: (id: string) => ["admin", "contests", id] as const,
    },
    coins: {
        transactions: (params?: Record<string, unknown>) =>
            ["admin", "coins", "transactions", params] as const,
    },
    beats: {
        list: (params?: Record<string, unknown>) =>
            ["admin", "beats", "list", params] as const,
        detail: (id: string) => ["admin", "beats", id] as const,
    },
} as const;

export const MUTATION_REGISTRY = {
    auth: {
        login: ["admin", "auth", "login"] as const,
        logout: ["admin", "auth", "logout"] as const,
    },
    contests: {
        create: ["admin", "contests", "create"] as const,
        update: ["admin", "contests", "update"] as const,
        cancel: ["admin", "contests", "cancel"] as const,
        confirmWinners: ["admin", "contests", "confirm-winners"] as const,
    },
    coins: {
        grant: ["admin", "coins", "grant"] as const,
    },
    beats: {
        create: ["admin", "beats", "create"] as const,
        createWithMedia: ["admin", "beats", "create-with-media"] as const,
        update: ["admin", "beats", "update"] as const,
        updateWithMedia: ["admin", "beats", "update-with-media"] as const,
        archive: ["admin", "beats", "archive"] as const,
        unarchive: ["admin", "beats", "unarchive"] as const,
        delete: ["admin", "beats", "delete"] as const,
        uploadAudio: ["admin", "beats", "upload-audio"] as const,
        uploadCover: ["admin", "beats", "upload-cover"] as const,
    },
} as const;

let server_mode = process.env.SERVER_MODE || 'LIVE'
console.log("🚀 ~ server_mode:", server_mode)


const local_config = {
    DATABASE: {
        NAME: process.env.DB_NAME || 'bullnex',
        USER: process.env.DB_USER || 'root',
        PASSWORD: process.env.DB_PASSWORD || '',
        HOST: process.env.DB_HOST || 'localhost',
        PORT: process.env.DB_PORT || 3306
    },

    IMAGE_BASE_URL: process.env.IMAGE_BASE_URL_LOCAL!,
    WEB_LINK: process.env.WEB_LINK_LOCAL!,

    ROLE: {
        ADMIN: 1,
        SUB_ADMIN: 2,
        SUPER_MASTER: 3,
        MASTER: 4,
        DEALER: 5,
        BROKER: 6,
        CLIENT: 7
    },

    MARKET: {
        NSE: 1,
        MCX: 2,
        NOPT: 3,
        MOPT: 4,
        NCDS: 5,
        FOREX: 6,
        COMEX: 7,
        GLOBAL: 8
    },


    //24h Time
    SESSION: {
        ONE: {
            START_TIME: '09:00',
            END_TIME: '17:00',
        },
        TWO: {
            START_TIME: '17:00',
            END_TIME: '23:30',
        }
    },

    AWS_BUCKET: {
        AWS_BUCKET_NAME: process.env.AWS_BUCKET_NAME!,
        AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY!,
        AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID!,
        AWS_REGION: process.env.AWS_REGION!,
    },

    NOT_TADABLE_SCRIPT_TOKEN: [265, 256265, 260105]
}

const uat_config = {
    DATABASE: {
        NAME: process.env.DB_NAME || 'bullnex',
        USER: process.env.DB_USER || 'root',
        PASSWORD: process.env.DB_PASSWORD || '',
        HOST: process.env.DB_HOST || 'localhost',
        PORT: process.env.DB_PORT || 3306
    },

    IMAGE_BASE_URL: process.env.IMAGE_BASE_URL_UAT!,
    WEB_LINK: process.env.WEB_LINK_UAT!,

    ROLE: {
        ADMIN: 1,
        SUB_ADMIN: 2,
        SUPER_MASTER: 3,
        MASTER: 4,
        DEALER: 5,
        BROKER: 6,
        CLIENT: 7
    },

    MARKET: {
        NSE: 1,
        MCX: 2,
        NOPT: 3,
        MOPT: 4,
        NCDS: 5,
        FOREX: 6,
        COMEX: 7,
        GLOBAL: 8
    },


    //24h Time
    SESSION: {
        ONE: {
            START_TIME: '09:00',
            END_TIME: '17:00',
        },
        TWO: {
            START_TIME: '17:00',
            END_TIME: '23:30',
        }
    },

    AWS_BUCKET: {
        AWS_BUCKET_NAME: process.env.AWS_BUCKET_NAME!,
        AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY!,
        AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID!,
        AWS_REGION: process.env.AWS_REGION!,
    },

    NOT_TADABLE_SCRIPT_TOKEN: [265, 256265, 260105]
}

const live_config = {
    DATABASE: {
        NAME: process.env.DB_LIVE_NAME || 'bullnex',
        USER: process.env.DB_LIVE_USER || 'root',
        PASSWORD: process.env.DB_LIVE_PASSWORD || '',
        HOST: process.env.DB_LIVE_HOST || 'localhost',
        PORT: process.env.DB_LIVE_PORT || 3306
    },
    IMAGE_BASE_URL: process.env.IMAGE_BASE_URL_LIVE,
    WEB_LINK: process.env.WEB_LINK_LIVE,

    ROLE: {
        ADMIN: 1,
        SUB_ADMIN: 2,
        SUPER_MASTER: 3,
        MASTER: 4,
        DEALER: 5,
        BROKER: 6,
        CLIENT: 7
    },

    MARKET: {
        NSE: 1,
        MCX: 2,
        NOPT: 3,
        MOPT: 4,
        NCDS: 5,
        FOREX: 6,
        COMEX: 7,
        GLOBAL: 8
    },

    //24 Time
    SESSION: {
        ONE: {
            START_TIME: '09:00',
            END_TIME: '17:00',
        },
        TWO: {
            START_TIME: '17:00',
            END_TIME: '23:30',
        }
    },

    AWS_BUCKET: {
        AWS_BUCKET_NAME: process.env.AWS_BUCKET_NAME!,
        AWS_SECRET_ACCESS_KEY: process.env.AWS_SECRET_ACCESS_KEY!,
        AWS_ACCESS_KEY_ID: process.env.AWS_ACCESS_KEY_ID!,
        AWS_REGION: process.env.AWS_REGION!,
    },

    NOT_TADABLE_SCRIPT_TOKEN: [265, 256265, 260105]
}

const db_config = server_mode === 'LIVE' ? live_config : server_mode === 'UAT' ? uat_config : local_config

export default db_config

// Server-side environment parsing and validation

const requiredVariables = ['GROQ_API_KEY'] as const;

function validateEnv() {
    const envConfig = {
        GROQ_API_KEY: process.env.GROQ_API_KEY,
    };

    // Keep track of any missing variables
    const missing: string[] = [];

    for (const key of requiredVariables) {
        if (!envConfig[key]) {
            missing.push(key);
        }
    }

    if (missing.length > 0) {
        throw new Error(
            `\n❌ Invalid environment configuration.\nMissing required environment variables: ${missing.join(', ')}\n`,
        );
    }

    return envConfig as Record<(typeof requiredVariables)[number], string>;
}

// this gets parsed & validated immediately upon import
export const env = validateEnv();

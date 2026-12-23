"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
exports.assertLiveIntegrationsConfigured = assertLiveIntegrationsConfigured;
const zod_1 = require("zod");
const loadEnv_1 = require("./loadEnv");
(0, loadEnv_1.loadEnvFiles)();
/**
 * Hostinger often fails to persist DATABASE_URL (reserved/stripped on apply).
 * Resolution order:
 * 1) DATABASE_URL / POSTGRES_URL / SUPABASE_DB_URL
 * 2) DB_USER + DB_PASSWORD + DB_HOST (+ DB_PORT/DB_NAME)
 */
function resolveDatabaseUrl() {
    const direct = process.env.DATABASE_URL?.trim() ||
        process.env.POSTGRES_URL?.trim() ||
        process.env.SUPABASE_DB_URL?.trim();
    if (direct)
        return direct;
    const user = process.env.DB_USER?.trim();
    const password = process.env.DB_PASSWORD ?? "";
    const host = process.env.DB_HOST?.trim();
    const port = process.env.DB_PORT?.trim() || "5432";
    const name = process.env.DB_NAME?.trim() || "postgres";
    if (!user || !host) {
        console.error("[env] DB missing. Have DB_USER=%s DB_HOST=%s DB_PASSWORD=%s (from panel or private/checkin.env)", user ? "yes" : "no", host ? "yes" : "no", process.env.DB_PASSWORD ? "yes" : "no");
        return undefined;
    }
    const encUser = encodeURIComponent(user);
    const encPass = encodeURIComponent(password);
    return `postgresql://${encUser}:${encPass}@${host}:${port}/${name}`;
}
// Normalize before Zod so either DATABASE_URL or DB_* parts work
const resolvedDbUrl = resolveDatabaseUrl();
if (resolvedDbUrl) {
    process.env.DATABASE_URL = resolvedDbUrl;
}
const envSchema = zod_1.z.object({
    NODE_ENV: zod_1.z.enum(["development", "test", "production"]).default("development"),
    PORT: zod_1.z.coerce.number().default(3000),
    HTTPS_PORT: zod_1.z.coerce.number().default(3443),
    PUBLIC_BASE_URL: zod_1.z.string().default("http://localhost:3000"),
    PUBLIC_HTTPS_BASE_URL: zod_1.z.string().optional().default(""),
    DATABASE_URL: zod_1.z.string().min(1),
    JWT_ACCESS_SECRET: zod_1.z.string().min(16),
    JWT_REFRESH_SECRET: zod_1.z.string().min(16),
    ACCESS_TOKEN_TTL_SECONDS: zod_1.z.coerce.number().default(900),
    REFRESH_TOKEN_TTL_SECONDS: zod_1.z.coerce.number().default(2_592_000),
    STAFF_PIN: zod_1.z.string().min(4),
    STAFF_SESSION_TTL_SECONDS: zod_1.z.coerce.number().default(43_200),
    DEFAULT_PHONE_COUNTRY: zod_1.z.string().default("US"),
    // V1 demo: skip Twilio SMS and issue session after GHL contact match
    SKIP_SMS_OTP: zod_1.z
        .string()
        .optional()
        .transform((v) => v !== "false" && v !== "0"),
    MOCK_INTEGRATIONS: zod_1.z
        .string()
        .optional()
        .transform((v) => v === "true" || v === "1"),
    TWILIO_ACCOUNT_SID: zod_1.z.string().optional().default(""),
    TWILIO_AUTH_TOKEN: zod_1.z.string().optional().default(""),
    TWILIO_FROM_NUMBER: zod_1.z.string().optional().default(""),
    GHL_API_BASE_URL: zod_1.z.string().default("https://services.leadconnectorhq.com"),
    GHL_ACCESS_TOKEN: zod_1.z.string().optional().default(""),
    GHL_LOCATION_ID: zod_1.z.string().optional().default(""),
    GHL_POINTS_FIELD_KEY: zod_1.z.string().optional().default(""),
    GHL_POINTS_FIELD_ID: zod_1.z.string().optional().default(""),
    /** Contact custom field for cafe member # ({{contact.member_number}}). */
    GHL_MEMBER_NUMBER_FIELD_KEY: zod_1.z.string().optional().default("member_number"),
    /**
     * GHL custom field id for member_number (contacts often return id+value only).
     * Default is the Fourtillfour location field confirmed via live contact dump.
     */
    GHL_MEMBER_NUMBER_FIELD_ID: zod_1.z
        .string()
        .optional()
        .default("6usIrzLfAreUjoe5DnkO"),
    GHL_CHECKIN_DATE_FIELD_KEY: zod_1.z.string().optional().default("checkin_date"),
    GHL_CHECKIN_DATE_FIELD_ID: zod_1.z.string().optional().default(""),
    /** Custom Object schema key for per-visit history (empty = skip). */
    GHL_CHECKIN_OBJECT_KEY: zod_1.z.string().optional().default("custom_objects.check_ins"),
    /** Field keys on that object (from merge tags {{custom_objects.check_ins.*}}). */
    GHL_CHECKIN_OBJECT_DATE_FIELD_KEY: zod_1.z.string().optional().default("checkin_date"),
    GHL_CHECKIN_OBJECT_POINTS_FIELD_KEY: zod_1.z.string().optional().default("points_total"),
    /** Primary/display name field on the Check-ins object ({{custom_objects.check_ins.check_in}}). */
    GHL_CHECKIN_OBJECT_NAME_FIELD_KEY: zod_1.z.string().optional().default("check_in"),
    /** Dropdown on the Check-ins object ({{custom_objects.check_ins.member_type}}): active_member | community. */
    GHL_CHECKIN_OBJECT_MEMBER_TYPE_FIELD_KEY: zod_1.z.string().optional().default("member_type"),
    /** Contact tag that marks an Active Member (case-insensitive). Everyone else is "community". */
    GHL_ACTIVE_MEMBER_TAG: zod_1.z.string().optional().default("active member"),
    /**
     * Association id between Contact and Check-ins (Settings → Custom Objects → Associations).
     * Required to write history unless associations.readonly can auto-resolve it.
     */
    GHL_CHECKIN_ASSOCIATION_ID: zod_1.z.string().optional().default(""),
    /**
     * Comma-separated GHL opportunity pipeline names allowed to log in.
     * Contact must have an opportunity in at least one of these pipelines.
     */
    GHL_ALLOWED_PIPELINE_NAMES: zod_1.z
        .string()
        .optional()
        .default("Active Member,Car Community"),
    /**
     * Pipelines that map to premium / Flying 4 theming.
     * If a contact is also in a non-premium allowed pipeline, premium wins.
     */
    GHL_PREMIUM_PIPELINE_NAMES: zod_1.z
        .string()
        .optional()
        .default("Active Member"),
    /**
     * For premium pipelines only: comma-separated stage names that grant app access.
     * Empty = any stage in the premium pipeline counts.
     * Default: Active Member + New Member stages only.
     */
    GHL_PREMIUM_ALLOWED_STAGE_NAMES: zod_1.z
        .string()
        .optional()
        .default("Active Member,New Member"),
    /**
     * For non-premium allowed pipelines (Car Community): stages that grant app access.
     * Empty = any stage in that pipeline counts.
     * Default: General Community only.
     */
    GHL_STANDARD_ALLOWED_STAGE_NAMES: zod_1.z
        .string()
        .optional()
        .default("General Community"),
    OUTBOX_POLL_INTERVAL_MS: zod_1.z.coerce.number().default(3000),
    OUTBOX_MAX_ATTEMPTS: zod_1.z.coerce.number().default(8),
    /** Calendar day for permanent-card daily limit (IANA tz). */
    CHECKIN_CALENDAR_TZ: zod_1.z.string().default("America/Los_Angeles"),
});
const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
    console.error("Invalid environment configuration:", parsed.error.flatten().fieldErrors);
    console.error("Tip: If Hostinger won't save DATABASE_URL, set DB_USER, DB_PASSWORD, DB_HOST, DB_PORT, DB_NAME instead.");
    process.exit(1);
}
exports.env = {
    ...parsed.data,
    SKIP_SMS_OTP: parsed.data.SKIP_SMS_OTP ?? true,
    MOCK_INTEGRATIONS: parsed.data.MOCK_INTEGRATIONS ?? true,
};
function assertLiveIntegrationsConfigured() {
    if (exports.env.MOCK_INTEGRATIONS)
        return;
    const missing = [];
    if (!exports.env.SKIP_SMS_OTP) {
        if (!exports.env.TWILIO_ACCOUNT_SID)
            missing.push("TWILIO_ACCOUNT_SID");
        if (!exports.env.TWILIO_AUTH_TOKEN)
            missing.push("TWILIO_AUTH_TOKEN");
        if (!exports.env.TWILIO_FROM_NUMBER)
            missing.push("TWILIO_FROM_NUMBER");
    }
    if (!exports.env.GHL_ACCESS_TOKEN)
        missing.push("GHL_ACCESS_TOKEN");
    if (!exports.env.GHL_LOCATION_ID)
        missing.push("GHL_LOCATION_ID");
    if (!exports.env.GHL_POINTS_FIELD_KEY && !exports.env.GHL_POINTS_FIELD_ID) {
        missing.push("GHL_POINTS_FIELD_KEY or GHL_POINTS_FIELD_ID");
    }
    if (missing.length > 0) {
        throw new Error(`MOCK_INTEGRATIONS=false but missing required env: ${missing.join(", ")}`);
    }
}
//# sourceMappingURL=config.js.map
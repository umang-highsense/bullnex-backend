import cron from "node-cron";
import axios from "axios";

const getHealthUrl = () => process.env.HEALTH_CHECK_URL || "https://bullnex-backend.onrender.com/api/helth";

// Ping the live server every 1 minute and log its status
cron.schedule("* * * * *", async () => {
    try {
        const { data } = await axios.get(getHealthUrl(), { timeout: 30000 });
        console.log(`[health] ${new Date().toISOString()} server status: ${data?.status} (db: ${data?.database})`);
    } catch (err: any) {
        const status = err?.response?.data?.status || err?.response?.status || err?.code || err?.message;
        console.error(`[health] ${new Date().toISOString()} server DOWN: ${status}`);
    }
});

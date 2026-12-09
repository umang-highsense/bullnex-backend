import cron from "node-cron";
import redis from "../../config/redis";


cron.schedule(
    "45 15 * * *",
    async () => {
        console.log("Cron running at 3:45 PM IST");
        await redis.set("force_complete_pending_order:all_order_cancel_by_cron", "1", "EX", 30);
    },
    { timezone: "Asia/Kolkata" }
);
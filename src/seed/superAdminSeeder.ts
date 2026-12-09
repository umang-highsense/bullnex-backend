import { db } from "../config/db";
import { Roles } from "../models/role";

async function createAdminRole() {
    try {

        const existing = await Roles.findOne({ where: { role_name: "Admin" } });

        if (!existing) {
            await Roles.create({
                role_name: "Admin",
                is_core: true,
                default_account_limit: 100,
                permissions: []
            });


            console.log("admin role created successfully.");
        } else {
            console.log("admin role already exists.");
        }
    } catch (error) {
        console.error("Error creating admin role:", error);
    } finally {
        await db.close();
        process.exit(0);
    }
}

createAdminRole();

import { writeReport } from ".";

console.log(await writeReport(process.env.MOKU_STATE_DIR || "state"));

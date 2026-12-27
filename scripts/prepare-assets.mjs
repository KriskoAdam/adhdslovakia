import fs from "node:fs";
// Binary assets are stored base64 in git and materialised before build.
fs.writeFileSync("public/images/lysmi-og.png", Buffer.from(fs.readFileSync("content/lysmi-og.png.b64", "utf8"), "base64"));
fs.copyFileSync("app/icon.png", "public/admin-icon.png");

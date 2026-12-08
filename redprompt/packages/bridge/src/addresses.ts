import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseAddressBook, type AddressBook, type RawAddressJson } from "./address-parser.js";

export * from "./address-parser.js";

export function loadAddressBook(customPath?: string): AddressBook {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const filePath = customPath ?? path.resolve(__dirname, "../addresses.json");
  const raw = JSON.parse(fs.readFileSync(filePath, "utf8")) as RawAddressJson;
  return parseAddressBook(raw);
}

import path from "node:path";
import { validateLabYamlFile } from "./validator.js";

const target = process.argv[2];
if (!target) {
  console.error("Usage: contracts-validate <path-to-lab.yaml>");
  process.exit(2);
}

const resolved = path.resolve(process.cwd(), target);
const result = validateLabYamlFile(resolved);

if (!result.valid) {
  console.error(`INVALID: ${resolved}`);
  for (const err of result.errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`VALID: ${resolved} (id=${result.data?.id}, difficulty=${result.data?.difficulty})`);
